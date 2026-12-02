import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { db } from '../database/database';
import { sanitizeText, sanitizeJson } from './sanitize';
import { api } from './api';

const normalizeDateStr = (d) => {
  if (!d) return '';
  const clean = String(d).trim();
  const dmyMatch = clean.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    let year = dmyMatch[3];
    if (year.length === 2) year = '20' + year;
    return `${year}-${month}-${day}`;
  }
  const ymdMatch = clean.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, '0');
    const day = ymdMatch[3].padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return clean;
};

export const bandService = {
  async cleanDuplicateBands() {
    try {
      const all = await db.getAllAsync('SELECT id, name, cloudId FROM my_bands ORDER BY id ASC;');
      if (!all || all.length <= 1) return;
      const seen = new Map();
      const duplicateIds = [];
      for (const b of all) {
        const normName = (b.name || '').trim().toLowerCase();
        if (!normName) continue;
        if (seen.has(normName)) {
          const prev = seen.get(normName);
          if (!prev.cloudId && b.cloudId) {
            duplicateIds.push(prev.id);
            seen.set(normName, b);
          } else {
            duplicateIds.push(b.id);
          }
        } else {
          seen.set(normName, b);
        }
      }

      for (const dupId of duplicateIds) {
        try {
          await this.delete(dupId);
        } catch (e) {}
      }
    } catch (err) {
      console.warn('Erro ao limpar bandas duplicadas:', err);
    }
  },

  async getAll() {
    try {
      const result = await db.getAllAsync('SELECT * FROM my_bands ORDER BY name ASC;');
      return result || [];
    } catch (error) {
      console.error('Error in bandService.getAll:', error);
      throw error;
    }
  },

  async checkUsername(username, excludeBandId = null) {
    try {
      const clean = (username || '').trim().toLowerCase().replace('@', '');
      if (clean.length < 3) {
        return { available: false, message: 'O username da banda deve ter no mínimo 3 caracteres.' };
      }
      if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
        return { available: false, message: 'Apenas letras, números e sublinhados (_).' };
      }

      // Check cloud API (uniqueness is strictly on the cloud API)
      return await api.checkBandUsername(clean, excludeBandId);
    } catch (e) {
      console.warn('Erro no checkUsername:', e);
      return { available: true, username: (username || '').trim().toLowerCase().replace('@', '') };
    }
  },

  async publishOfflineBandToCloud(bandId, publicSlug) {
    const clean = (publicSlug || '').trim().toLowerCase().replace('@', '');
    if (clean.length < 3) {
      throw new Error('O username da banda deve ter no mínimo 3 caracteres.');
    }
    const check = await api.checkBandUsername(clean);
    if (!check.available) {
      throw new Error(check.message || 'Este username não está disponível.');
    }

    // 1. Update publicSlug in local SQLite
    await db.runAsync('UPDATE my_bands SET publicSlug = ? WHERE id = ?;', [clean, bandId]);

    // 2. Sync to cloud (this creates the band in the cloud API and returns cloudId)
    const syncRes = await this.syncBandToCloud(bandId, true);

    // 3. Log activity
    await this.logBandActivity(bandId, 'online_mode', `publicou a banda na nuvem como @${clean}!`);

    return syncRes;
  },

  async insert(name, imageUri, startDate = '', endDate = '', bandType = 'cover', isCover = 1, isAutoral = 0, city = '', state = '', country = '', genres = '[]', links = '{}', instagram = '', youtube = '', spotify = '', tiktok = '', facebook = '', publicSlug = '', skipLog = false) {
    const cleanName = sanitizeText(name, 100);
    try {
      if (skipLog && cleanName) {
        try {
          const existingByName = await db.getAllAsync(
            'SELECT id FROM my_bands WHERE LOWER(TRIM(name)) = LOWER(TRIM(?)) LIMIT 1;',
            [cleanName]
          );
          if (existingByName && existingByName.length > 0) {
            return existingByName[0].id;
          }
        } catch (e) {}
      }
      const result = await db.runAsync(
        'INSERT INTO my_bands (name, imageUri, startDate, endDate, bandType, isCover, isAutoral, city, state, country, genres, links, instagram, youtube, spotify, tiktok, facebook, publicSlug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);',
        [
          cleanName,
          imageUri,
          sanitizeText(startDate, 20) || '',
          sanitizeText(endDate, 20) || '',
          sanitizeText(bandType, 20) || 'cover',
          isCover !== undefined ? isCover : 1,
          isAutoral !== undefined ? isAutoral : 0,
          sanitizeText(city, 100) || '',
          sanitizeText(state, 100) || '',
          sanitizeText(country, 100) || '',
          sanitizeJson(genres) || '[]',
          sanitizeJson(links) || '{}',
          sanitizeText(instagram, 100) || '',
          sanitizeText(youtube, 200) || '',
          sanitizeText(spotify, 200) || '',
          sanitizeText(tiktok, 100) || '',
          sanitizeText(facebook, 200) || '',
          sanitizeText(publicSlug, 50) || ''
        ]
      );
      const newId = result.lastInsertRowId;
      if (!skipLog) {
        try {
          await this.logBandActivity(newId, 'created_band', `criou a banda ${name.trim()}`);
        } catch (e) {}
      }
      return newId;
    } catch (error) {
      if (cleanName && String(error?.message || error).toLowerCase().includes('unique')) {
        try {
          const existing = await db.getAllAsync(
            'SELECT id FROM my_bands WHERE LOWER(TRIM(name)) = LOWER(TRIM(?)) LIMIT 1;',
            [cleanName]
          );
          if (existing && existing.length > 0) {
            return existing[0].id;
          }
        } catch (findErr) {}
      }
      console.error('Error in bandService.insert:', error);
      throw error;
    }
  },

  async update(id, name, imageUri, startDate = '', endDate = '', bandType = 'cover', isCover = 1, isAutoral = 0, city = '', state = '', country = '', genres = '[]', links = '{}', instagram = '', youtube = '', spotify = '', tiktok = '', facebook = '', publicSlug = '') {
    try {
      await db.runAsync(
        'UPDATE my_bands SET name = ?, imageUri = ?, startDate = ?, endDate = ?, bandType = ?, isCover = ?, isAutoral = ?, city = ?, state = ?, country = ?, genres = ?, links = ?, instagram = ?, youtube = ?, spotify = ?, tiktok = ?, facebook = ?, publicSlug = ?, hasLocalChanges = 1 WHERE id = ?;',
        [
          sanitizeText(name, 100),
          imageUri,
          sanitizeText(startDate, 20) || '',
          sanitizeText(endDate, 20) || '',
          sanitizeText(bandType, 20) || 'cover',
          isCover !== undefined ? isCover : 1,
          isAutoral !== undefined ? isAutoral : 0,
          sanitizeText(city, 100) || '',
          sanitizeText(state, 100) || '',
          sanitizeText(country, 100) || '',
          sanitizeJson(genres) || '[]',
          sanitizeJson(links) || '{}',
          sanitizeText(instagram, 100) || '',
          sanitizeText(youtube, 200) || '',
          sanitizeText(spotify, 200) || '',
          sanitizeText(tiktok, 100) || '',
          sanitizeText(facebook, 200) || '',
          sanitizeText(publicSlug, 50) || '',
          id
        ]
      );
      await this.logBandActivity(id, 'update_band', `atualizou os dados da banda: ${name.trim()}`);
    } catch (error) {
      console.error('Error in bandService.update:', error);
      throw error;
    }
  },

  async delete(id) {
    try {
      // 1. Obter os dados da banda antes da exclusão (para recuperar cloudId)
      let band = null;
      try {
        const rows = await db.getAllAsync('SELECT * FROM my_bands WHERE id = ?;', [id]);
        if (rows && rows.length > 0) {
          band = rows[0];
        }
      } catch (findErr) {
        console.warn('Erro ao buscar banda para exclusão:', findErr);
      }

      // 2. Se a banda estiver sincronizada na nuvem, apagar/desvincular no servidor
      if (band && band.cloudId) {
        try {
          await api.deleteBand(band.cloudId);
        } catch (cloudErr) {
          console.warn('Erro ao excluir banda na nuvem (ou já removida):', cloudErr);
        }
      }

      // 3. Excluir dados relacionados no SQLite local (cascata manual para segurança)
      try {
        await db.runAsync('DELETE FROM band_songs WHERE bandId = ?;', [id]);
      } catch (e) {}

      try {
        await db.runAsync('DELETE FROM band_members WHERE bandId = ?;', [id]);
      } catch (e) {}

      try {
        await db.runAsync('DELETE FROM band_finances WHERE bandId = ?;', [id]);
      } catch (e) {}

      try {
        await db.runAsync('DELETE FROM band_activity_logs WHERE bandId = ?;', [id]);
      } catch (e) {}

      // 4. Excluir setlists e músicas associadas vinculadas a esta banda
      try {
        await db.runAsync(`
          DELETE FROM setlist_songs 
          WHERE setlistId IN (SELECT id FROM setlists WHERE myBandId = ?);
        `, [id]);
        await db.runAsync('DELETE FROM setlists WHERE myBandId = ?;', [id]);
      } catch (e) {}

      // 5. Excluir o registro principal da banda
      await db.runAsync('DELETE FROM my_bands WHERE id = ?;', [id]);

      // 6. Limpar cache de perfil em AsyncStorage se contiver a banda
      try {
        const cachedStr = await AsyncStorage.getItem('user_profile_cache');
        if (cachedStr) {
          const cached = JSON.parse(cachedStr);
          if (cached && Array.isArray(cached.bands)) {
            cached.bands = cached.bands.filter(b => b && b.bandId !== id && b.id !== String(id));
            await AsyncStorage.setItem('user_profile_cache', JSON.stringify(cached));
          }
        }
      } catch (cacheErr) {}

    } catch (error) {
      console.error('Error in bandService.delete:', error);
      throw error;
    }
  },

  async updateMyMemberId(bandId, memberId) {
    try {
      await db.runAsync('UPDATE my_bands SET myMemberId = ? WHERE id = ?;', [memberId, bandId]);
    } catch (error) {
      console.error('Error in bandService.updateMyMemberId:', error);
    }
  },

  async toggleNetworkVisibility(id, isVisible) {
    try {
      await db.runAsync('UPDATE my_bands SET isNetworkVisible = ? WHERE id = ?;', [isVisible ? 1 : 0, id]);
    } catch (error) {
      console.error('Error in bandService.toggleNetworkVisibility:', error);
      throw error;
    }
  },

  async updateBandCashBalance(bandId, balance) {
    try {
      await db.runAsync('UPDATE my_bands SET manualCashBalance = ?, hasLocalChanges = 1 WHERE id = ?;', [balance, bandId]);
      this.autoSyncIfOnline(bandId).catch(() => {});
      return true;
    } catch (error) {
      console.error('Error in bandService.updateBandCashBalance:', error);
      return false;
    }
  },

  // ===== GESTÃO DE REPERTÓRIO DA BANDA (band_songs) =====
  async getBandSongs(bandId) {
    try {
      const result = await db.getAllAsync(
        'SELECT s.*, bs.isFavorite as isBandFavorite FROM band_songs bs JOIN songs s ON bs.songId = s.id WHERE bs.bandId = ? ORDER BY s.name ASC;',
        [bandId]
      );
      if (!result || result.length === 0) return [];
      
      // Carregar song_links para as músicas em uma única query otimizada
      try {
        const songIds = result.map(s => s.id);
        const placeholders = songIds.map(() => '?').join(',');
        const allLinks = await db.getAllAsync(`SELECT * FROM song_links WHERE songId IN (${placeholders});`, songIds);

        const linksBySongId = {};
        if (allLinks && allLinks.length > 0) {
          for (const l of allLinks) {
            if (!linksBySongId[l.songId]) linksBySongId[l.songId] = [];
            linksBySongId[l.songId].push(l);
          }
        }

        return result.map(song => ({
          ...song,
          isFavorite: song.isBandFavorite !== undefined ? Boolean(song.isBandFavorite) : Boolean(song.isFavorite),
          links: linksBySongId[song.id] || []
        }));
      } catch (linkErr) {
        return result.map(song => ({
          ...song,
          isFavorite: song.isBandFavorite !== undefined ? Boolean(song.isBandFavorite) : Boolean(song.isFavorite),
          links: []
        }));
      }
    } catch (error) {
      console.error('Error in bandService.getBandSongs:', error);
      return [];
    }
  },

  async toggleBandSongFavorite(bandId, songId, currentIsFavorite) {
    try {
      const newStatus = currentIsFavorite ? 0 : 1;
      await db.runAsync(
        'UPDATE band_songs SET isFavorite = ? WHERE bandId = ? AND songId = ?;',
        [newStatus, bandId, songId]
      );
      this.autoSyncIfOnline(bandId).catch(e => console.log('Background sync on favorite toggle:', e));
      return newStatus;
    } catch (error) {
      console.error('Error in bandService.toggleBandSongFavorite:', error);
      throw error;
    }
  },

  async addSongToBand(bandId, songId) {
    try {
      const existing = await db.getAllAsync(
        'SELECT 1 FROM band_songs WHERE bandId = ? AND songId = ?;',
        [bandId, songId]
      );
      if (existing && existing.length > 0) {
        // Música já pertence ao repertório desta banda!
        return;
      }
      await db.runAsync(
        'INSERT OR IGNORE INTO band_songs (bandId, songId) VALUES (?, ?);',
        [bandId, songId]
      );
      const songRow = await db.getAllAsync('SELECT name FROM songs WHERE id = ?;', [songId]);
      const songName = songRow && songRow[0] ? songRow[0].name : 'música';
      await this.logBandActivity(bandId, 'add_song', `adicionou a música: ${songName}`);
    } catch (error) {
      console.error('Error in bandService.addSongToBand:', error);
    }
  },

  async addSongsToBand(bandId, songIds) {
    try {
      if (!Array.isArray(songIds) || songIds.length === 0) return;
      let actuallyAdded = 0;
      for (const songId of songIds) {
        const existing = await db.getAllAsync(
          'SELECT 1 FROM band_songs WHERE bandId = ? AND songId = ?;',
          [bandId, songId]
        );
        if (!existing || existing.length === 0) {
          await db.runAsync(
            'INSERT OR IGNORE INTO band_songs (bandId, songId) VALUES (?, ?);',
            [bandId, songId]
          );
          actuallyAdded++;
        }
      }
      if (actuallyAdded > 0) {
        await this.logBandActivity(bandId, 'add_songs', `adicionou ${actuallyAdded} música${actuallyAdded > 1 ? 's' : ''} ao repertório`);
      }
    } catch (error) {
      console.error('Error in bandService.addSongsToBand:', error);
    }
  },

  async removeSongFromBand(bandId, songId) {
    try {
      const songRow = await db.getAllAsync('SELECT name FROM songs WHERE id = ?;', [songId]);
      const songName = songRow && songRow[0] ? songRow[0].name : 'música';
      await db.runAsync(
        'DELETE FROM band_songs WHERE bandId = ? AND songId = ?;',
        [bandId, songId]
      );
      await this.logBandActivity(bandId, 'remove_song', `removeu a música: ${songName}`);
    } catch (error) {
      console.error('Error in bandService.removeSongFromBand:', error);
    }
  },

  // ===== GESTÃO FINANCEIRA DA BANDA (band_finances) =====
  async getBandFinances(bandId) {
    try {
      const result = await db.getAllAsync(
        'SELECT * FROM band_finances WHERE bandId = ? ORDER BY date DESC, id DESC;',
        [bandId]
      );
      return result || [];
    } catch (error) {
      console.error('Error in bandService.getBandFinances:', error);
      return [];
    }
  },

  async addFinancialEntry(bandId, title, amount, type, date, status = 'paid', notes = '', setlistId = null) {
    try {
      const result = await db.runAsync(
        'INSERT INTO band_finances (bandId, title, amount, type, date, status, notes, setlistId) VALUES (?, ?, ?, ?, ?, ?, ?, ?);',
        [bandId, sanitizeText(title, 200), parseFloat(amount) || 0, sanitizeText(type, 20), sanitizeText(date, 20) || '', sanitizeText(status, 20), sanitizeText(notes, 500) || '', setlistId]
      );
      const finId = result.lastInsertRowId;
      try {
        await this.logBandActivity(bandId, 'added_finance', `registrou financeiro: ${title.trim()}`);
      } catch (e) {}
      return finId;
    } catch (error) {
      console.error('Error in bandService.addFinancialEntry:', error);
      throw error;
    }
  },

  async updateFinancialEntry(id, title, amount, type, date, status, notes) {
    try {
      await db.runAsync(
        'UPDATE band_finances SET title = ?, amount = ?, type = ?, date = ?, status = ?, notes = ? WHERE id = ?;',
        [sanitizeText(title, 200), parseFloat(amount) || 0, sanitizeText(type, 20), sanitizeText(date, 20) || '', sanitizeText(status, 20), sanitizeText(notes, 500) || '', id]
      );
      try {
        const row = await db.getAllAsync('SELECT bandId FROM band_finances WHERE id = ?;', [id]);
        if (row && row[0]) {
          await this.logBandActivity(row[0].bandId, 'updated_finance', `atualizou financeiro: ${title.trim()}`);
        }
      } catch (e) {}
    } catch (error) {
      console.error('Error in bandService.updateFinancialEntry:', error);
      throw error;
    }
  },

  async toggleFinanceStatus(id, currentStatus) {
    try {
      const nextStatus = currentStatus === 'paid' ? 'pending' : 'paid';
      await db.runAsync(
        'UPDATE band_finances SET status = ? WHERE id = ?;',
        [nextStatus, id]
      );
      return nextStatus;
    } catch (error) {
      console.error('Error in bandService.toggleFinanceStatus:', error);
      throw error;
    }
  },

  async deleteFinancialEntry(id) {
    try {
      try {
        const row = await db.getAllAsync('SELECT bandId, title FROM band_finances WHERE id = ?;', [id]);
        if (row && row[0]) {
          await this.logBandActivity(row[0].bandId, 'deleted_finance', `removeu registro financeiro: ${row[0].title.trim()}`);
        }
      } catch (e) {}
      await db.runAsync('DELETE FROM band_finances WHERE id = ?;', [id]);
    } catch (error) {
      console.error('Error in bandService.deleteFinancialEntry:', error);
      throw error;
    }
  },

  // ===== GESTÃO DE INTEGRANTES DA BANDA (band_members) =====
  async getBandMembers(bandId) {
    try {
      const result = await db.getAllAsync(
        'SELECT * FROM band_members WHERE bandId = ? ORDER BY status ASC, name ASC;',
        [bandId]
      );
      return result || [];
    } catch (error) {
      console.error('Error in bandService.getBandMembers:', error);
      return [];
    }
  },

  async getMembers(bandId) {
    return this.getBandMembers(bandId);
  },

  async addBandMember(bandId, name, role, phone = '', startDate = '', endDate = '', status = 'active', cycles = '[]', username = '', inviteMessage = '', replyMessage = '', isLeader = 0) {
    try {
      const result = await db.runAsync(
        'INSERT INTO band_members (bandId, name, role, phone, startDate, endDate, status, cycles, username, inviteMessage, replyMessage, isLeader) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);',
        [bandId, sanitizeText(name, 100), sanitizeText(role, 100), sanitizeText(phone, 20), sanitizeText(startDate, 20), sanitizeText(endDate, 20), sanitizeText(status, 20), sanitizeJson(cycles), sanitizeText(username, 50) || '', sanitizeText(inviteMessage, 500) || '', sanitizeText(replyMessage, 500) || '', isLeader ? 1 : 0]
      );
      await this.logBandActivity(bandId, 'add_member', `adicionou o integrante: ${name.trim()}`);
      return result.lastInsertRowId;
    } catch (error) {
      console.error('Error in bandService.addBandMember:', error);
      throw error;
    }
  },

  async updateBandMember(id, name, role, phone = '', startDate = '', endDate = '', status = 'active', cycles = '[]', username = '', inviteMessage = '', replyMessage = '', isLeader = 0) {
    try {
      const existing = await db.getAllAsync('SELECT bandId FROM band_members WHERE id = ?;', [id]);
      const bandId = existing && existing[0] ? existing[0].bandId : null;
      await db.runAsync(
        'UPDATE band_members SET name = ?, role = ?, phone = ?, startDate = ?, endDate = ?, status = ?, cycles = ?, username = ?, inviteMessage = ?, replyMessage = ?, isLeader = ? WHERE id = ?;',
        [sanitizeText(name, 100), sanitizeText(role, 100), sanitizeText(phone, 20), sanitizeText(startDate, 20), sanitizeText(endDate, 20), sanitizeText(status, 20), sanitizeJson(cycles), sanitizeText(username, 50) || '', sanitizeText(inviteMessage, 500) || '', sanitizeText(replyMessage, 500) || '', isLeader ? 1 : 0, id]
      );
      if (bandId) {
        await this.logBandActivity(bandId, 'update_member', `atualizou o integrante: ${name.trim()}`);
      }
    } catch (error) {
      console.error('Error in bandService.updateBandMember:', error);
      throw error;
    }
  },

  async updateMemberLeaderStatus(id, isLeader) {
    try {
      await db.runAsync(
        'UPDATE band_members SET isLeader = ? WHERE id = ?;',
        [isLeader ? 1 : 0, id]
      );
    } catch (error) {
      console.error('Error in bandService.updateMemberLeaderStatus:', error);
      throw error;
    }
  },

  async updateMemberStatusAndReply(id, status, replyMessage = '', startDate = '') {
    try {
      if (startDate) {
        await db.runAsync(
          'UPDATE band_members SET status = ?, replyMessage = ?, startDate = ? WHERE id = ?;',
          [sanitizeText(status, 20), sanitizeText(replyMessage, 500) || '', sanitizeText(startDate, 20), id]
        );
      } else {
        await db.runAsync(
          'UPDATE band_members SET status = ?, replyMessage = ? WHERE id = ?;',
          [sanitizeText(status, 20), sanitizeText(replyMessage, 500) || '', id]
        );
      }
    } catch (error) {
      console.error('Error in bandService.updateMemberStatusAndReply:', error);
    }
  },

  async deleteBandMember(id) {
    try {
      try {
        const memRows = await db.getAllAsync('SELECT bandId, name FROM band_members WHERE id = ?;', [id]);
        if (memRows && memRows[0]) {
          await this.logBandActivity(memRows[0].bandId, 'removed_member', `removeu o integrante: ${memRows[0].name.trim()}`);
        }
      } catch (e) {}
      await db.runAsync('DELETE FROM band_members WHERE id = ?;', [id]);
    } catch (error) {
      console.error('Error in bandService.deleteBandMember:', error);
      throw error;
    }
  },

  // ===== GESTÃO DE DIVISÃO DE CACHÊ POR INTEGRANTE =====
  async saveShowCacheSplit(setlistId, splitsMap, cacheStatus = 'paid', skipAutoSync = false) {
    try {
      const key = `cache_split_${setlistId}`;
      const jsonVal = JSON.stringify(splitsMap || {});
      try {
        await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);', [key, jsonVal]);
        await db.runAsync('UPDATE setlists SET cacheStatus = ? WHERE id = ?;', [cacheStatus, setlistId]);
        // Marca a banda como alterada e envia para a nuvem (sen�o o pr�ximo pull sobrescreve o pagamento)
        if (!skipAutoSync) {
          try {
            const slRows = await db.getAllAsync('SELECT myBandId FROM setlists WHERE id = ?;', [setlistId]);
            const bId = slRows && slRows[0] ? slRows[0].myBandId : null;
            if (bId) {
              await this.markBandNeedsSync(bId);
              this.autoSyncIfOnline(bId).catch(() => {});
            }
          } catch (markErr) {}
        }
      } catch (sqle) {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(key, jsonVal);
        }
      }
    } catch (error) {
      console.error('Error in bandService.saveShowCacheSplit:', error);
    }
  },

  async getShowCacheSplit(setlistId) {
    try {
      const key = `cache_split_${setlistId}`;
      try {
        const rows = await db.getAllAsync('SELECT value FROM settings WHERE key = ?;', [key]);
        if (rows && rows.length > 0 && rows[0].value) {
          return JSON.parse(rows[0].value);
        }
      } catch (sqle) {}

      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(key);
        if (data) return JSON.parse(data);
      }
      return {};
    } catch (error) {
      console.error('Error in bandService.getShowCacheSplit:', error);
      return {};
    }
  },

  async updateBandSyncDataJson(bandId, syncDataJson) {
    try {
      const jsonStr = typeof syncDataJson === 'string' ? syncDataJson : JSON.stringify(syncDataJson || {});
      try {
        await db.runAsync('UPDATE my_bands SET syncDataJson = ? WHERE id = ?;', [jsonStr, bandId]);
      } catch (colErr) {
        if (colErr && String(colErr.message || colErr).includes('syncDataJson')) {
          try {
            await db.execAsync("ALTER TABLE my_bands ADD COLUMN syncDataJson TEXT;");
            await db.runAsync('UPDATE my_bands SET syncDataJson = ? WHERE id = ?;', [jsonStr, bandId]);
          } catch (e) {}
        }
      }
    } catch (error) {
      console.error('Error in bandService.updateBandSyncDataJson:', error);
    }
  },

  // ==========================================
  // CLOUD COLLABORATION & SYNC (OFFLINE-FIRST)
  // ==========================================

  async getBandById(id) {
    try {
      const rows = await db.getAllAsync('SELECT * FROM my_bands WHERE id = ?;', [id]);
      return rows && rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('Error in bandService.getBandById:', error);
      return null;
    }
  },

  async updateCloudInfo(id, cloudId, cloudVersion, lastSyncedAt, isNetworkVisible, clearLocalChanges = true) {
    try {
      // S� limpa o flag de altera��es locais ap�s um push bem-sucedido; atualiza��es de metadados preservam altera��es pendentes
      const sql = clearLocalChanges
        ? 'UPDATE my_bands SET cloudId = ?, cloudVersion = ?, lastSyncedAt = ?, isNetworkVisible = ?, hasLocalChanges = 0 WHERE id = ?;'
        : 'UPDATE my_bands SET cloudId = ?, cloudVersion = ?, lastSyncedAt = ?, isNetworkVisible = ? WHERE id = ?;';
      await db.runAsync(sql, [cloudId, cloudVersion, lastSyncedAt, isNetworkVisible ? 1 : 0, id]);
    } catch (error) {
      console.error('Error in bandService.updateCloudInfo:', error);
    }
  },

  async logBandActivity(bandId, actionType, description, metadata = null) {
    if (!bandId) return;
    try {
      let authorName = 'Usuário';
      let authorId = null;
      try {
        const userInfoStr = await AsyncStorage.getItem('user_info');
        if (userInfoStr) {
          const user = JSON.parse(userInfoStr);
          authorName = user.username || user.displayName || user.email || 'Usuário';
          authorId = user.id || user.userId || null;
        }
      } catch (uErr) {}

      const metaStr = metadata ? JSON.stringify(metadata) : null;
      await db.runAsync(
        'INSERT INTO band_activity_logs (bandId, actionType, authorName, authorId, description, metadataJson, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?);',
        [bandId, actionType, authorName, authorId, description, metaStr, new Date().toISOString()]
      );

      // Toda alteração marca que a banda precisa sincronizar
      await this.markBandNeedsSync(bandId);

      // Se a banda já for online, sincroniza automaticamente em background
      this.autoSyncIfOnline(bandId).catch(() => {});
    } catch (err) {
      console.warn('Error in bandService.logBandActivity:', err);
    }
  },

  async getBandActivityLogs(bandId, limit = 50) {
    try {
      const rows = await db.getAllAsync(
        'SELECT * FROM band_activity_logs WHERE bandId = ? ORDER BY createdAt DESC, id DESC LIMIT ?;',
        [bandId, limit]
      );
      return rows || [];
    } catch (err) {
      console.warn('Error in bandService.getBandActivityLogs:', err);
      return [];
    }
  },

  // ===== API COMO FONTE DA VERDADE (logado) =====
  // Toda alteração em banda online é enviada imediatamente para a API. Se a API recusar,
  // a cópia local é restaurada a partir da nuvem; se não houver conexão, fica pendente e o usuário é avisado.
  _commitTimers: {},
  _commitWaiters: {},
  _commitChains: {},
  _commitListeners: new Set(),

  onCloudCommit(listener) {
    this._commitListeners.add(listener);
    return () => this._commitListeners.delete(listener);
  },

  _emitCloudCommit(evt) {
    for (const fn of this._commitListeners) {
      try { fn(evt); } catch (e) {}
    }
  },

  async commitBandToCloud(bandId) {
    if (!bandId) return { skipped: true };
    const loggedIn = await api.isLoggedIn();
    if (!loggedIn) return { skipped: true };
    const local = await this.getBandById(bandId);
    // Se a banda NÃO possui cloudId, ela é estritamente offline!
    // NUNCA deve ser enviada para a nuvem de forma automática sem consentimento do usuário.
    if (!local || !local.cloudId) return { skipped: true };

    try {
      await this.syncBandToCloud(bandId, false);
      this._emitCloudCommit({ bandId, ok: true });
      return { ok: true };
    } catch (e) {
      // A API é a referência: tenta restaurar a cópia local com o estado da nuvem
      let reverted = false;
      try {
        await this.pullBandFromCloud(bandId);
        reverted = true;
      } catch (pullErr) {}
      this._emitCloudCommit({ bandId, ok: false, reverted, error: e?.message });
      return { ok: false, reverted, error: e?.message };
    }
  },

  // Agrupa alterações em sequência (debounce) e serializa os envios por banda
  autoSyncIfOnline(bandId) {
    if (!bandId) return Promise.resolve({ skipped: true });
    return new Promise((resolve) => {
      (this._commitWaiters[bandId] = this._commitWaiters[bandId] || []).push(resolve);
      clearTimeout(this._commitTimers[bandId]);
      this._commitTimers[bandId] = setTimeout(() => {
        const waiters = this._commitWaiters[bandId] || [];
        this._commitWaiters[bandId] = [];
        const prev = this._commitChains[bandId] || Promise.resolve();
        const run = prev.catch(() => {}).then(() => this.commitBandToCloud(bandId));
        this._commitChains[bandId] = run;
        run.then(res => waiters.forEach(w => w(res)), err => waiters.forEach(w => w({ ok: false, error: err?.message })));
      }, 400);
    });
  },

  async markBandNeedsSync(bandId) {
    if (!bandId) return;
    try {
      await db.runAsync('UPDATE my_bands SET hasLocalChanges = 1 WHERE id = ?;', [bandId]);
    } catch (e) {
      console.warn('Error in bandService.markBandNeedsSync:', e);
    }
  },

  async checkSyncStatus(bandId) {
    try {
      const localBand = await this.getBandById(bandId);
      if (!localBand) return { isSynced: false, hasRemoteUpdates: false };

      if (!localBand.cloudId) {
        return { isSynced: false, hasRemoteUpdates: false, localBand };
      }

      const cloudBands = await api.getMyCloudBands();
      const cloudBand = cloudBands.find(b => b.id === localBand.cloudId || b.id === Number(localBand.cloudId));

      if (!cloudBand) {
        return { isSynced: false, hasRemoteUpdates: false, localBand };
      }

      const localVersion = localBand.cloudVersion || 0;
      const remoteVersion = cloudBand.version || 0;
      const hasRemoteUpdates = remoteVersion > localVersion;

      return {
        isSynced: true,
        isLeader: cloudBand.isLeader,
        localVersion,
        remoteVersion,
        hasRemoteUpdates,
        cloudBand,
        localBand,
        lastSyncedAt: localBand.lastSyncedAt
      };
    } catch (error) {
      console.error('Error in bandService.checkSyncStatus:', error);
      return { isSynced: false, hasRemoteUpdates: false, error: error.message };
    }
  },

  async syncBandToCloud(bandId, allowCreate = false) {
    try {
      const localBand = await this.getBandById(bandId);
      if (!localBand) throw new Error('Banda não encontrada localmente.');

      let cloudId = localBand.cloudId;

      // Se a banda não tem vínculo com a nuvem e a criação não foi expressamente autorizada, encerra
      if (!cloudId && !allowCreate) {
        return {
          success: false,
          skipped: true,
          message: 'Banda offline não configurada para sincronização na nuvem.'
        };
      }

      const loggedIn = await api.isLoggedIn();
      if (!loggedIn) throw new Error('Você precisa estar logado na sua conta BandLink para sincronizar.');

      // 1. Gather all local data for this band
      const members = await this.getBandMembers(bandId);
      const repertoireSongs = await this.getBandSongs(bandId);
      const finances = await this.getBandFinances(bandId);

      // Convert local image to base64 if needed so it is portable to any device/user
      let syncImageUri = localBand.imageUri || '';
      if (syncImageUri && (syncImageUri.startsWith('file://') || syncImageUri.startsWith('content://'))) {
        try {
          if (Platform.OS !== 'web' && FileSystem) {
            const base64Data = await FileSystem.readAsStringAsync(syncImageUri, {
              encoding: FileSystem.EncodingType.Base64,
            });
            if (base64Data) {
              syncImageUri = `data:image/jpeg;base64,${base64Data}`;
            }
          }
        } catch (imgErr) {
          console.log('Could not convert local image to base64 for cloud sync:', imgErr);
        }
      }

      // Snapshot structure - preserva dados existentes na nuvem se as tabelas locais estiverem vazias (modo online)
      let existingCloudSnapshot = null;
      if (localBand.syncDataJson) {
        try {
          existingCloudSnapshot = typeof localBand.syncDataJson === 'string' ? JSON.parse(localBand.syncDataJson) : localBand.syncDataJson;
        } catch (e) {}
      }

      // Se a imagem local não é base64 nem http (ou se a conversão do file:// falhou), NUNCA sobrescreva a nuvem com vazio!
      if (!syncImageUri || syncImageUri.startsWith('file://') || syncImageUri.startsWith('content://')) {
        const cloudExistingImage = existingCloudSnapshot?.band?.imageUri;
        if (cloudExistingImage && !cloudExistingImage.startsWith('file://') && !cloudExistingImage.startsWith('content://')) {
          syncImageUri = cloudExistingImage;
        } else {
          syncImageUri = null;
        }
      }

      // Gather setlists (Agenda / Shows / Ensaios) for this band
      let setlists = [];
      try {
        const rawSetlists = await db.getAllAsync('SELECT * FROM setlists WHERE myBandId = ? ORDER BY date DESC, id DESC;', [bandId]);
        if (rawSetlists && rawSetlists.length > 0) {
          setlists = await Promise.all(rawSetlists.map(async (sl) => {
            const songsInSetlist = await db.getAllAsync(
              `SELECT ss.songId, ss.order_num, ss.customDuration, ss.customNotes, ss.rehearsalStatus, ss.rehearsalNotes,
                      s.name, s.originalBand, s.duration, s.style, s.lyrics, s.chords, s.tabs, s.defaultView, s.scrollSpeed
               FROM setlist_songs ss
               LEFT JOIN songs s ON ss.songId = s.id
               WHERE ss.setlistId = ?
               ORDER BY ss.order_num ASC;`,
              [sl.id]
            );
            // Deduplicate and cap at 100
            const seenSongIds = new Set();
            let cleanList = [];
            for (const item of (songsInSetlist || [])) {
              if (item.songId >= 0 && seenSongIds.has(item.songId)) continue;
              if (item.songId >= 0) seenSongIds.add(item.songId);
              cleanList.push({
                ...item,
                id: item.songId,
                songId: item.songId,
              });
              if (cleanList.length >= 100) break;
            }
            // Se por algum motivo a tabela local setlist_songs estiver vazia para esta setlist, preserva as músicas que já estavam no snapshot da nuvem
            if (cleanList.length === 0 && Array.isArray(existingCloudSnapshot?.setlists)) {
              const cloudSl = existingCloudSnapshot.setlists.find(csl =>
                String(csl.id) === String(sl.id) ||
                (csl.name && sl.name && csl.name.trim().toLowerCase() === sl.name.trim().toLowerCase() && String(csl.date || '').trim() === String(sl.date || '').trim())
              );
              if (cloudSl && Array.isArray(cloudSl.songs) && cloudSl.songs.length > 0) {
                cleanList = cloudSl.songs;
              }
            }

            // Carrega divisão de cachê persistida localmente ou preserva da nuvem
            let cacheSplit = null;
            try {
              const splitRows = await db.getAllAsync('SELECT value FROM settings WHERE key = ?;', [`cache_split_${sl.id}`]);
              if (splitRows && splitRows.length > 0 && splitRows[0].value) {
                cacheSplit = JSON.parse(splitRows[0].value);
              }
            } catch (e) {}

            if (!cacheSplit && sl.name && sl.date) {
              try {
                const nameDateKey = `cache_split_${sl.name.trim().toLowerCase()}_${String(sl.date).trim()}`;
                const splitRows = await db.getAllAsync('SELECT value FROM settings WHERE key = ?;', [nameDateKey]);
                if (splitRows && splitRows.length > 0 && splitRows[0].value) {
                  cacheSplit = JSON.parse(splitRows[0].value);
                }
              } catch (e) {}
            }

            if (!cacheSplit && Array.isArray(existingCloudSnapshot?.setlists)) {
              const cloudSl = existingCloudSnapshot.setlists.find(csl =>
                (sl.id && String(csl.id) === String(sl.id)) ||
                (csl.name && sl.name && csl.name.trim().toLowerCase() === sl.name.trim().toLowerCase() && String(csl.date || '').trim() === String(sl.date || '').trim())
              );
              if (cloudSl?.cacheSplit) {
                cacheSplit = cloudSl.cacheSplit;
              }
            }

            const isSlPaid = (sl.cacheStatus === 'paid' || sl.cacheStatus === 'Recebido') ||
                             (cacheSplit?.status === 'paid') ||
                             (sl.status === 'Confirmed' || sl.status === 'paid' || sl.status === 'Recebido') ||
                             (!sl.cacheStatus && !cacheSplit && !sl.status);
            const resolvedCacheStatus = isSlPaid ? 'paid' : 'pending';

            return {
              ...sl,
              cacheSplit: cacheSplit || sl.cacheSplit || null,
              cacheStatus: resolvedCacheStatus,
              songs: cleanList
            };
          }));
        }
      } catch (sle) {
        console.warn('Could not read setlists for band sync:', sle);
      }

      // Gather activity logs for this band
      let activityLogs = [];
      try {
        activityLogs = await this.getBandActivityLogs(bandId, 60);
      } catch (ale) {
        console.warn('Could not read activity logs for band sync:', ale);
      }

      const finalMembers = (members && members.length > 0) ? members : (existingCloudSnapshot?.members || []);
      const finalFinances = (finances && finances.length > 0) ? finances : (existingCloudSnapshot?.finances || []);
      const finalSongs = (repertoireSongs && repertoireSongs.length > 0)
        ? (repertoireSongs || []).map(s => ({
            id: s.id || s.songId,
            name: s.name,
            originalBand: s.originalBand,
            style: s.style,
            duration: s.duration,
            defaultView: s.defaultView,
            lyrics: s.lyrics,
            chords: s.chords,
            tabs: s.tabs,
            isFavorite: s.isFavorite,
            links: s.links || []
          }))
        : (existingCloudSnapshot?.songs || []);
      // Mescla setlists locais com os setlists existentes no snapshot da nuvem sem perdas
      const mergedSetlistsMap = new Map();
      if (Array.isArray(existingCloudSnapshot?.setlists)) {
        existingCloudSnapshot.setlists.forEach(csl => {
          if (csl) {
            const key = csl.id ? String(csl.id) : `${String(csl.name || csl.title || '').trim().toLowerCase()}_${String(csl.date || '').trim()}`;
            mergedSetlistsMap.set(key, csl);
          }
        });
      }
      (setlists || []).forEach(lsl => {
        if (lsl) {
          const lslKey = lsl.id ? String(lsl.id) : `${String(lsl.name || lsl.title || '').trim().toLowerCase()}_${String(lsl.date || '').trim()}`;
          const lslNameDate = `${String(lsl.name || lsl.title || '').trim().toLowerCase()}_${String(lsl.date || '').trim()}`;
          for (const [k, v] of mergedSetlistsMap.entries()) {
            const vNameDate = `${String(v.name || v.title || '').trim().toLowerCase()}_${String(v.date || '').trim()}`;
            if (k === lslKey || (lslNameDate && vNameDate === lslNameDate)) {
              mergedSetlistsMap.delete(k);
              break;
            }
          }
          mergedSetlistsMap.set(lslKey, lsl);
        }
      });
      const finalSetlists = Array.from(mergedSetlistsMap.values());
      const finalActivityLogs = (activityLogs && activityLogs.length > 0) ? activityLogs : (existingCloudSnapshot?.activityLogs || []);

      const syncPayloadData = {
        activityLogs: finalActivityLogs,
        band: {
          name: localBand.name,
          imageUri: syncImageUri,
          city: localBand.city,
          state: localBand.state,
          country: localBand.country,
          bandType: localBand.bandType,
          genres: localBand.genres,
          links: localBand.links,
          instagram: localBand.instagram,
          youtube: localBand.youtube,
          spotify: localBand.spotify,
          tiktok: localBand.tiktok,
          facebook: localBand.facebook,
        },
        members: finalMembers,
        finances: finalFinances,
        songs: finalSongs,
        setlists: finalSetlists,
        manualCashBalance: localBand.manualCashBalance !== undefined && localBand.manualCashBalance !== null
          ? localBand.manualCashBalance
          : (existingCloudSnapshot?.manualCashBalance ?? null),
        syncedAt: new Date().toISOString()
      };

      const syncPayload = {
        name: localBand.name,
        publicSlug: localBand.publicSlug || '',
        genre: localBand.genres || '',
        description: localBand.city ? `${localBand.city}${localBand.state ? ', ' + localBand.state : ''}` : '',
        ...(syncImageUri ? { imageUri: syncImageUri } : {}),
        city: localBand.city || '',
        state: localBand.state || '',
        country: localBand.country || '',
        bandType: localBand.bandType || '',
        genresJson: typeof localBand.genres === 'string' ? localBand.genres : JSON.stringify(localBand.genres || []),
        linksJson: typeof localBand.links === 'string' ? localBand.links : JSON.stringify(localBand.links || {}),
        instagram: localBand.instagram || '',
        youtube: localBand.youtube || '',
        spotify: localBand.spotify || '',
        isNetworkVisible: Boolean(localBand.isNetworkVisible),
        syncDataJson: JSON.stringify(syncPayloadData)
      };

      cloudId = localBand.cloudId || cloudId;

      // If no cloudId, check if we need to create it
      if (!cloudId) {
        if (!allowCreate) {
          return { success: false, skipped: true, message: 'Banda offline.' };
        }
        // Check if already in myCloudBands with same name
        const myCloudBands = await api.getMyCloudBands();
        const existing = myCloudBands.find(b => b.name?.trim().toLowerCase() === localBand.name.trim().toLowerCase());
        if (existing) {
          cloudId = existing.id;
        } else {
          const createRes = await api.createBand({
            name: localBand.name,
            publicSlug: localBand.publicSlug || '',
            genre: localBand.genres,
            description: localBand.city,
            imageUri: syncImageUri || null
          });
          cloudId = createRes?.bandId || createRes?.id;
        }
      }

      if (!cloudId) {
        throw new Error('Não foi possível obter a identificação da banda na nuvem.');
      }

      // Sync payload to cloud
      const syncRes = await api.syncBand(cloudId, syncPayload);

      // Update local SQLite
      const now = new Date().toISOString();
      await this.updateCloudInfo(
        bandId,
        cloudId,
        syncRes.version || (localBand.cloudVersion || 0) + 1,
        now,
        syncRes.isNetworkVisible !== undefined ? syncRes.isNetworkVisible : localBand.isNetworkVisible
      );

      return {
        success: true,
        cloudId,
        version: syncRes.version,
        lastSyncedAt: now,
        isNetworkVisible: syncRes.isNetworkVisible,
        message: 'Banda e repertório sincronizados na nuvem!'
      };
    } catch (error) {
      console.error('Error in bandService.syncBandToCloud:', error);
      throw error;
    }
  },

  async pullBandFromCloud(bandId, fallbackCloudData = null) {
    try {
      const localBand = await this.getBandById(bandId);
      if (!localBand) throw new Error('Banda não encontrada localmente.');
      if (!localBand.cloudId) throw new Error('Esta banda ainda não possui vínculo com a nuvem.');

      const loggedIn = await api.isLoggedIn();
      if (!loggedIn) throw new Error('Faça login para baixar as atualizações do líder.');

      // Pull from cloud (with fallback to preloaded cloud data if /pull times out)
      let cloudData = null;
      try {
        cloudData = await api.pullBand(localBand.cloudId);
      } catch (pullApiErr) {
        if (fallbackCloudData) {
          cloudData = fallbackCloudData;
        } else {
          throw pullApiErr;
        }
      }
      if (!cloudData && fallbackCloudData) {
        cloudData = fallbackCloudData;
      }
      if (!cloudData) {
        throw new Error('Nenhum dado retornado da nuvem para esta banda.');
      }

      let snapshot = {};
      if (cloudData.syncDataJson) {
        try {
          snapshot = typeof cloudData.syncDataJson === 'string'
            ? JSON.parse(cloudData.syncDataJson)
            : cloudData.syncDataJson;
        } catch (e) {
          console.log('Error parsing cloudData.syncDataJson in pullBandFromCloud:', e);
          snapshot = {};
        }
      }

      // 1. Update band basic metadata and save image locally
      let incomingImage = cloudData.imageUri || snapshot.band?.imageUri;
      let finalImageUri = localBand.imageUri;

      // Se a imagem local era um arquivo que não existe mais no disco, limpa para restaurar da nuvem
      if (finalImageUri && finalImageUri.startsWith('file://') && Platform.OS !== 'web' && FileSystem) {
        try {
          const info = await FileSystem.getInfoAsync(finalImageUri);
          if (!info.exists) {
            finalImageUri = null;
          }
        } catch {
          finalImageUri = null;
        }
      }

      if (incomingImage) {
        if (incomingImage.startsWith('data:image/')) {
          if (Platform.OS !== 'web' && FileSystem && FileSystem.documentDirectory) {
            try {
              const base64Data = incomingImage.replace(/^data:image\/\w+;base64,/, '');
              const filename = `${FileSystem.documentDirectory}band_${bandId}_logo.jpg`;
              await FileSystem.writeAsStringAsync(filename, base64Data, {
                encoding: FileSystem.EncodingType.Base64,
              });
              finalImageUri = filename;
            } catch (fsErr) {
              console.log('Error saving incoming cloud image to disk:', fsErr);
              finalImageUri = incomingImage;
            }
          } else {
            finalImageUri = incomingImage;
          }
        } else if (incomingImage.startsWith('http://') || incomingImage.startsWith('https://')) {
          finalImageUri = incomingImage;
        } else if (incomingImage.startsWith('file://')) {
          if (Platform.OS !== 'web' && FileSystem) {
            try {
              const info = await FileSystem.getInfoAsync(incomingImage);
              if (info.exists) {
                finalImageUri = incomingImage;
              } else if (cloudData.id) {
                finalImageUri = api.getBandLogoUrl(cloudData.id);
              }
            } catch (e) {
              if (cloudData.id) finalImageUri = api.getBandLogoUrl(cloudData.id);
            }
          }
        }
      } else if (!finalImageUri && cloudData.id) {
        finalImageUri = api.getBandLogoUrl(cloudData.id);
      }

      const bandName = snapshot.band?.name || cloudData.name || localBand.name;
      const bCity = snapshot.band?.city !== undefined ? snapshot.band.city : (cloudData.city !== undefined ? cloudData.city : localBand.city);
      const bState = snapshot.band?.state !== undefined ? snapshot.band.state : (cloudData.state !== undefined ? cloudData.state : localBand.state);
      const bCountry = snapshot.band?.country !== undefined ? snapshot.band.country : (cloudData.country !== undefined ? cloudData.country : localBand.country);
      const bType = snapshot.band?.bandType !== undefined ? snapshot.band.bandType : (cloudData.bandType !== undefined ? cloudData.bandType : localBand.bandType);
      const bGenres = snapshot.band?.genres !== undefined ? snapshot.band.genres : (cloudData.genresJson || cloudData.genre || localBand.genres);
      const bLinks = snapshot.band?.links !== undefined ? snapshot.band.links : (cloudData.linksJson || localBand.links);
      const bInsta = snapshot.band?.instagram !== undefined ? snapshot.band.instagram : (cloudData.instagram !== undefined ? cloudData.instagram : localBand.instagram);
      const bYt = snapshot.band?.youtube !== undefined ? snapshot.band.youtube : (cloudData.youtube !== undefined ? cloudData.youtube : localBand.youtube);
      const bSpot = snapshot.band?.spotify !== undefined ? snapshot.band.spotify : (cloudData.spotify !== undefined ? cloudData.spotify : localBand.spotify);
      const bTikTok = snapshot.band?.tiktok !== undefined ? snapshot.band.tiktok : (cloudData.tiktok !== undefined ? cloudData.tiktok : localBand.tiktok);
      const bFb = snapshot.band?.facebook !== undefined ? snapshot.band.facebook : (cloudData.facebook !== undefined ? cloudData.facebook : localBand.facebook);

      await db.runAsync(
        `UPDATE my_bands SET 
          name = ?, 
          imageUri = COALESCE(?, imageUri),
          city = COALESCE(?, city),
          state = COALESCE(?, state),
          country = COALESCE(?, country),
          bandType = COALESCE(?, bandType),
          genres = COALESCE(?, genres),
          links = COALESCE(?, links),
          instagram = COALESCE(?, instagram),
          youtube = COALESCE(?, youtube),
          spotify = COALESCE(?, spotify),
          tiktok = COALESCE(?, tiktok),
          facebook = COALESCE(?, facebook),
          isNetworkVisible = ?,
          cloudVersion = ?,
          lastSyncedAt = ?
        WHERE id = ?;`,
        [
          bandName,
          finalImageUri,
          bCity,
          bState,
          bCountry,
          bType,
          typeof bGenres === 'string' ? bGenres : JSON.stringify(bGenres || []),
          typeof bLinks === 'string' ? bLinks : JSON.stringify(bLinks || {}),
          bInsta,
          bYt,
          bSpot,
          bTikTok,
          bFb,
          cloudData.isNetworkVisible ? 1 : 0,
          cloudData.version || localBand.cloudVersion || 0,
          new Date().toISOString(),
          bandId
        ]
      );

      if (snapshot.manualCashBalance !== undefined && snapshot.manualCashBalance !== null) {
        try {
          await db.runAsync('UPDATE my_bands SET manualCashBalance = ? WHERE id = ?;', [parseFloat(snapshot.manualCashBalance) || 0, bandId]);
        } catch (e) {}
      }

      // 2. Synchronize songs & repertoire into local SQLite
      const syncedSongIds = new Set();
      if (snapshot.songs && Array.isArray(snapshot.songs)) {
        for (const song of snapshot.songs) {
          if (!song.name) continue;
          // Check if song already exists in local songs table
          const existing = await db.getAllAsync(
            "SELECT id FROM songs WHERE LOWER(TRIM(name)) = ? AND LOWER(TRIM(COALESCE(originalBand, ''))) = ?;",
            [song.name.trim().toLowerCase(), (song.originalBand || '').trim().toLowerCase()]
          );

          let localSongId = existing && existing.length > 0 ? existing[0].id : null;

          if (!localSongId) {
            // Insert new song into offline SQLite
            const insertResult = await db.runAsync(
              `INSERT INTO songs (name, originalBand, style, duration, defaultView, lyrics, chords, tabs, isFavorite)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
              [
                song.name,
                song.originalBand || '',
                song.style || '',
                song.duration || '',
                song.defaultView || 'lyrics',
                song.lyrics || '',
                song.chords || '',
                song.tabs || '',
                song.isFavorite ? 1 : 0
              ]
            );
            localSongId = insertResult.lastInsertRowId;
          } else {
            // Update lyrics, chords, tabs if cloud is newer
            await db.runAsync(
              `UPDATE songs SET 
                lyrics = COALESCE(?, lyrics),
                chords = COALESCE(?, chords),
                tabs = COALESCE(?, tabs),
                duration = COALESCE(?, duration),
                style = COALESCE(?, style)
              WHERE id = ?;`,
              [song.lyrics, song.chords, song.tabs, song.duration, song.style, localSongId]
            );
          }

          // Link song to this band repertoire and keep favorite status in sync
          if (localSongId) {
            syncedSongIds.add(localSongId);
            await db.runAsync(
              `INSERT INTO band_songs (bandId, songId, isFavorite) VALUES (?, ?, ?)
               ON CONFLICT(bandId, songId) DO UPDATE SET isFavorite = excluded.isFavorite;`,
              [bandId, localSongId, song.isFavorite ? 1 : 0]
            );
          }
        }
      }

      // Regra Banda Online: só mantém no repertório da banda as músicas que existem na nuvem se a nuvem tiver músicas
      if (snapshot.songs && Array.isArray(snapshot.songs) && snapshot.songs.length > 0) {
        if (syncedSongIds.size > 0) {
          const placeholders = Array.from(syncedSongIds).map(() => '?').join(',');
          await db.runAsync(
            `DELETE FROM band_songs WHERE bandId = ? AND songId NOT IN (${placeholders});`,
            [bandId, ...Array.from(syncedSongIds)]
          );
        }
      }

      // 3. Synchronize setlists into local SQLite
      const rawLocalSetlists = await db.getAllAsync(
        'SELECT * FROM setlists WHERE myBandId = ? OR myBandId IS NULL;',
        [bandId]
      );
      const localSetlists = Array.isArray(rawLocalSetlists) ? [...rawLocalSetlists] : [];
      const matchedLocalIds = new Set();

      if (snapshot.setlists && Array.isArray(snapshot.setlists)) {
        for (const sl of snapshot.setlists) {
          if (!sl.name) continue;
          const slNameClean = sl.name.trim().toLowerCase();
          const slNormDate = normalizeDateStr(sl.date);

          // Find an unmatched local setlist with same name and matching date
          let matchedItem = null;
          for (const item of localSetlists) {
            if (matchedLocalIds.has(item.id)) continue;
            const itemNameClean = (item.name || '').trim().toLowerCase();
            if (itemNameClean !== slNameClean) continue;

            const itemNormDate = normalizeDateStr(item.date);
            if (slNormDate) {
              if (itemNormDate === slNormDate) {
                matchedItem = item;
                break;
              }
            } else {
              if (!itemNormDate) {
                matchedItem = item;
                break;
              }
            }
          }

          let localSetlistId = matchedItem ? matchedItem.id : null;
          if (matchedItem && matchedItem.myBandId !== bandId) {
            try {
              await db.runAsync('UPDATE setlists SET myBandId = ? WHERE id = ?;', [bandId, matchedItem.id]);
            } catch (e) {}
          }

          const isSlPaid = (sl.cacheStatus === 'paid' || sl.cacheStatus === 'Recebido') ||
                           (sl.cacheSplit?.status === 'paid') ||
                           (sl.status === 'Confirmed' || sl.status === 'paid' || sl.status === 'Recebido') ||
                           (!sl.cacheStatus && !sl.cacheSplit && !sl.status);
          const slCacheStatus = isSlPaid ? 'paid' : 'pending';

          if (!localSetlistId) {
            const slLocal = sl.local || sl.venue || sl.location || sl.place || '';
            const insSl = await db.runAsync(
              `INSERT INTO setlists (name, type, myBandId, date, time, local, cachê, notes, cacheStatus, isFavorite)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
              [
                sl.name,
                sl.type || 'show',
                bandId,
                sl.date || '',
                sl.time || '',
                slLocal,
                sl.cache || sl.cachê || '',
                sl.notes || '',
                slCacheStatus,
                sl.isFavorite ? 1 : 0
              ]
            );
            localSetlistId = insSl.lastInsertRowId;
            localSetlists.push({
              id: localSetlistId,
              name: sl.name,
              type: sl.type || 'show',
              myBandId: bandId,
              date: sl.date || '',
              time: sl.time || '',
              local: slLocal,
              cacheStatus: slCacheStatus
            });
            matchedLocalIds.add(localSetlistId);
          } else {
            matchedLocalIds.add(localSetlistId);
            const slLocal = sl.local || sl.venue || sl.location || sl.place || '';
            // Update existing setlist event data
            await db.runAsync(
              `UPDATE setlists SET
                name = ?,
                type = CASE WHEN ? IS NOT NULL AND ? != '' THEN ? ELSE type END,
                date = CASE WHEN ? IS NOT NULL AND ? != '' THEN ? ELSE date END,
                time = CASE WHEN ? IS NOT NULL AND ? != '' THEN ? ELSE time END,
                local = CASE WHEN ? IS NOT NULL AND ? != '' THEN ? ELSE local END,
                cachê = CASE WHEN ? IS NOT NULL AND ? != '' THEN ? ELSE cachê END,
                notes = CASE WHEN ? IS NOT NULL AND ? != '' THEN ? ELSE notes END,
                cacheStatus = ?
               WHERE id = ?;`,
              [
                sl.name,
                sl.type, sl.type, sl.type,
                sl.date, sl.date, sl.date,
                sl.time, sl.time, sl.time,
                slLocal, slLocal, slLocal,
                sl.cache || sl.cachê, sl.cache || sl.cachê, sl.cache || sl.cachê,
                sl.notes, sl.notes, sl.notes,
                slCacheStatus,
                localSetlistId
              ]
            );
          }

          // Link songs in setlist (apenas se houver músicas no snapshot da nuvem para não apagar setlists locais acidentalmente)
          if (localSetlistId && Array.isArray(sl.songs) && sl.songs.length > 0) {
            const seenSongIds = new Set();
            const resolvedRows = [];
            for (let i = 0; i < sl.songs.length; i++) {
              if (resolvedRows.length >= 100) break;
              const slSong = sl.songs[i];
              if (!slSong) continue;

              const rawSongId = slSong.songId !== undefined && slSong.songId !== null ? slSong.songId : slSong.id;
              if (rawSongId === -1 || rawSongId === -2) {
                resolvedRows.push({
                  songId: rawSongId,
                  customDuration: slSong.customDuration || '',
                  customNotes: slSong.customNotes || '',
                  rehearsalStatus: slSong.rehearsalStatus || 'none',
                  rehearsalNotes: slSong.rehearsalNotes || ''
                });
                continue;
              }

              if (!slSong.name) continue;
              let sId = null;
              const matchSong = await db.getAllAsync(
                'SELECT id FROM songs WHERE LOWER(TRIM(name)) = ?;',
                [slSong.name.trim().toLowerCase()]
              );
              if (matchSong && matchSong.length > 0) {
                sId = matchSong[0].id;
              } else {
                // Insere a música localmente caso ainda não exista para garantir vínculo íntegro na setlist
                try {
                  const insSong = await db.runAsync(
                    `INSERT INTO songs (name, originalBand, style, duration, defaultView, lyrics, chords, tabs, isFavorite)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
                    [
                      slSong.name.trim(),
                      slSong.originalBand || '',
                      slSong.style || '',
                      slSong.duration || '',
                      slSong.defaultView || 'chords',
                      slSong.lyrics || '',
                      slSong.chords || '',
                      slSong.tabs || '',
                      slSong.isFavorite ? 1 : 0
                    ]
                  );
                  sId = insSong.lastInsertRowId;
                } catch (insErr) {}
              }

              if (sId) {
                if (seenSongIds.has(sId)) continue;
                seenSongIds.add(sId);
                resolvedRows.push({
                  songId: sId,
                  customDuration: slSong.customDuration || '',
                  customNotes: slSong.customNotes || '',
                  rehearsalStatus: slSong.rehearsalStatus || 'none',
                  rehearsalNotes: slSong.rehearsalNotes || ''
                });
              }
            }

            if (resolvedRows.length > 0) {
              await db.runAsync('DELETE FROM setlist_songs WHERE setlistId = ?;', [localSetlistId]);
              for (let orderIdx = 0; orderIdx < resolvedRows.length; orderIdx++) {
                const row = resolvedRows[orderIdx];
                await db.runAsync(
                  'INSERT INTO setlist_songs (setlistId, songId, order_num, customDuration, customNotes, rehearsalStatus, rehearsalNotes) VALUES (?, ?, ?, ?, ?, ?, ?);',
                  [localSetlistId, row.songId, orderIdx, row.customDuration, row.customNotes, row.rehearsalStatus, row.rehearsalNotes]
                );
              }
            }
          }
        }
      }

      // Preserva setlists locais criados pelo usuário e persiste cacheSplit no banco
      if (snapshot.setlists && Array.isArray(snapshot.setlists)) {
        for (const sl of snapshot.setlists) {
          if (sl.cacheSplit) {
            const localMatchId = Array.from(matchedLocalIds).find(id => {
              const item = localSetlists.find(l => l.id === id);
              return item && (
                (sl.id && String(item.id) === String(sl.id)) ||
                (sl.name && item.name && sl.name.trim().toLowerCase() === item.name.trim().toLowerCase() && String(sl.date || '').trim() === String(item.date || '').trim())
              );
            });
            if (localMatchId) {
              try {
                const splitVal = JSON.stringify(sl.cacheSplit);
                await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);', [`cache_split_${localMatchId}`, splitVal]);
                if (sl.name && sl.date) {
                  const nameDateKey = `cache_split_${sl.name.trim().toLowerCase()}_${String(sl.date).trim()}`;
                  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);', [nameDateKey, splitVal]);
                }
              } catch (e) {}
            }
          }
        }
      }

      // 4. Synchronize band members into local SQLite
      // Coleta integrantes oficiais: primeiro da API relacional (cloudData.members), depois fallback/complemento com snapshot
      let cloudMembers = Array.isArray(cloudData.members) && cloudData.members.length > 0
        ? cloudData.members
        : [];

      if (cloudMembers.length === 0) {
        try {
          const directMembers = await api.getBandMembers(localBand.cloudId);
          if (Array.isArray(directMembers) && directMembers.length > 0) {
            cloudMembers = directMembers;
          }
        } catch (e) {}
      }

      const snapshotMembers = Array.isArray(snapshot.members) ? snapshot.members : [];
      const unifiedMembers = [];
      const seenUsernames = new Set();

      for (const cm of cloudMembers) {
        const uClean = (cm.username || '').trim().toLowerCase().replace('@', '');
        if (uClean) seenUsernames.add(uClean);
        const matchSnap = snapshotMembers.find(sm => {
          const smClean = (sm.username || '').trim().toLowerCase().replace('@', '');
          return (smClean && smClean === uClean) ||
                 (sm.name && cm.displayName && sm.name.trim().toLowerCase() === cm.displayName.trim().toLowerCase());
        });

        unifiedMembers.push({
          name: cm.displayName || cm.username || matchSnap?.name || 'Membro',
          role: cm.role || matchSnap?.role || 'Member',
          phone: matchSnap?.phone || '',
          startDate: matchSnap?.startDate || '',
          endDate: matchSnap?.endDate || '',
          status: cm.status === 'Accepted' ? 'active' : (cm.status || 'active'),
          cycles: matchSnap?.cycles || '[]',
          username: uClean,
          isLeader: cm.isLeader ? 1 : (matchSnap?.isLeader ? 1 : 0)
        });
      }

      for (const sm of snapshotMembers) {
        const smClean = (sm.username || '').trim().toLowerCase().replace('@', '');
        if (smClean && seenUsernames.has(smClean)) continue;
        if (!sm.name) continue;
        const nameClean = sm.name.trim().toLowerCase();
        if (unifiedMembers.some(m => m.name.trim().toLowerCase() === nameClean)) continue;

        unifiedMembers.push({
          name: sm.name,
          role: sm.role || '',
          phone: sm.phone || '',
          startDate: sm.startDate || '',
          endDate: sm.endDate || '',
          status: sm.status || 'active',
          cycles: sm.cycles || '[]',
          username: smClean,
          isLeader: sm.isLeader ? 1 : 0
        });
      }

      // Regra Banda Online: substitui integrantes locais pelos integrantes oficiais da nuvem
      if (unifiedMembers.length > 0) {
        try {
          try {
            await db.execAsync("ALTER TABLE band_members ADD COLUMN cycles TEXT DEFAULT '[]';");
          } catch (e) {}
          await db.runAsync('DELETE FROM band_members WHERE bandId = ?;', [bandId]);
          for (const m of unifiedMembers) {
            await db.runAsync(
              'INSERT INTO band_members (bandId, name, role, phone, startDate, endDate, status, cycles, username, isLeader) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);',
              [bandId, m.name, m.role || '', m.phone || '', m.startDate || '', m.endDate || '', m.status || 'active', m.cycles || '[]', m.username || '', m.isLeader ? 1 : 0]
            );
          }
        } catch (memSyncErr) {
          console.log('Error syncing band members in pullBandFromCloud:', memSyncErr);
        }
      }

      // 5. Synchronize band finances into local SQLite
      if (snapshot.finances && Array.isArray(snapshot.finances)) {
        try {
          for (const f of snapshot.finances) {
            if (!f.title) continue;
            const existingFin = await db.getAllAsync(
              'SELECT id FROM band_finances WHERE bandId = ? AND LOWER(title) = ? AND COALESCE(date, "") = ?;',
              [bandId, f.title.trim().toLowerCase(), f.date || '']
            );

            if (!existingFin || existingFin.length === 0) {
              await db.runAsync(
                'INSERT INTO band_finances (bandId, title, amount, type, date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?);',
                [bandId, f.title, f.amount || 0, f.type || 'income', f.date || '', f.status || 'paid', f.notes || '']
              );
            }
          }
        } catch (finSyncErr) {
          console.log('Error syncing band finances in pullBandFromCloud:', finSyncErr);
        }
      }

      // 6. Synchronize band activity logs into local SQLite
      if (snapshot.activityLogs && Array.isArray(snapshot.activityLogs)) {
        try {
          for (const act of snapshot.activityLogs) {
            if (!act.description) continue;
            const existingAct = await db.getAllAsync(
              'SELECT id FROM band_activity_logs WHERE bandId = ? AND description = ? AND createdAt = ?;',
              [bandId, act.description, act.createdAt || '']
            );
            if (!existingAct || existingAct.length === 0) {
              await db.runAsync(
                'INSERT INTO band_activity_logs (bandId, actionType, authorName, authorId, description, metadataJson, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?);',
                [bandId, act.actionType || 'update', act.authorName || 'Membro', act.authorId || null, act.description, act.metadataJson || null, act.createdAt || new Date().toISOString()]
              );
            }
          }
        } catch (actSyncErr) {
          console.log('Error syncing band activity logs in pullBandFromCloud:', actSyncErr);
        }
      }

      // Update local band sync state and syncDataJson cache
      const rawSyncJson = typeof cloudData.syncDataJson === 'string'
        ? cloudData.syncDataJson
        : (cloudData.syncDataJson ? JSON.stringify(cloudData.syncDataJson) : null);

      try {
        await db.runAsync(
          'UPDATE my_bands SET cloudVersion = ?, hasLocalChanges = 0, lastSyncedAt = ?, syncDataJson = COALESCE(?, syncDataJson) WHERE id = ?;',
          [cloudData.version || localBand.cloudVersion || 0, new Date().toISOString(), rawSyncJson, bandId]
        );
      } catch (colErr) {
        if (colErr && String(colErr.message || colErr).includes('syncDataJson')) {
          try {
            await db.execAsync("ALTER TABLE my_bands ADD COLUMN syncDataJson TEXT;");
            await db.runAsync(
              'UPDATE my_bands SET cloudVersion = ?, hasLocalChanges = 0, lastSyncedAt = ?, syncDataJson = COALESCE(?, syncDataJson) WHERE id = ?;',
              [cloudData.version || localBand.cloudVersion || 0, new Date().toISOString(), rawSyncJson, bandId]
            );
          } catch (retryErr) {
            await db.runAsync(
              'UPDATE my_bands SET cloudVersion = ?, hasLocalChanges = 0, lastSyncedAt = ? WHERE id = ?;',
              [cloudData.version || localBand.cloudVersion || 0, new Date().toISOString(), bandId]
            );
          }
        } else {
          throw colErr;
        }
      }

      return {
        success: true,
        version: cloudData.version,
        message: 'Todas as músicas, cifras e setlists atualizados no seu app offline!'
      };
    } catch (error) {
      console.error('Error in bandService.pullBandFromCloud:', error);
      throw error;
    }
  },

  async syncAllUserBandsFromCloud(force = false, onProgress = null) {
    try {
      try {
        await db.execAsync("ALTER TABLE my_bands ADD COLUMN syncDataJson TEXT;");
      } catch (e) {}
      const loggedIn = await api.isLoggedIn();
      if (!loggedIn) return { success: false, reason: 'not_logged_in' };

      const myCloudBands = await api.getMyCloudBands();
      if (!Array.isArray(myCloudBands) || myCloudBands.length === 0) {
        return { success: true, count: 0 };
      }

      const localBands = await this.getAll();
      let importedOrUpdatedCount = 0;
      const total = myCloudBands.length;
      let currentIndex = 0;

      for (const cb of myCloudBands) {
        if (!cb || !cb.id) continue;
        currentIndex++;
        const percent = Math.round((currentIndex / total) * 100);

        try {
          // Check if band already exists locally by cloudId or by exact name (my_bands.name is UNIQUE in SQLite)
          let local = (localBands || []).find(b => 
            (b.cloudId && Number(b.cloudId) === Number(cb.id)) ||
            (b.name && cb.name && b.name.trim().toLowerCase() === cb.name.trim().toLowerCase())
          );

          let localBandId = local ? local.id : null;

          if (!localBandId) {
            let initialImage = null;
            if (cb.imageUri && !cb.imageUri.startsWith('file://')) {
              initialImage = cb.imageUri;
            }

            // Band exists in cloud but not locally -> create it in local SQLite!
            localBandId = await this.insert(
              cb.name || 'Minha Banda',
              initialImage,
              '',
              '',
              cb.bandType || 'cover',
              cb.bandType === 'autoral' ? 0 : 1,
              cb.bandType === 'autoral' ? 1 : 0,
              cb.city || '',
              cb.state || '',
              cb.country || 'Brasil',
              cb.genresJson || cb.genre || '[]',
              '{}',
              cb.instagram || '',
              cb.youtube || '',
              cb.spotify || '',
              '',
              '',
              cb.publicSlug || cb.username || '',
              true // skipLog = true to avoid fake created_band activity log on sync
            );

            // Update cloud info on the new band
            await this.updateCloudInfo(
              localBandId,
              cb.id,
              0,
              cb.lastSyncedAt || new Date().toISOString(),
              cb.isNetworkVisible ? 1 : 0
            );
            if (cb.syncDataJson) {
              await this.updateBandSyncDataJson(localBandId, cb.syncDataJson);
            }

            // Pull all songs, setlists, and details from cloud for this band
            if (onProgress) {
              try {
                onProgress({
                  bandId: localBandId,
                  isSyncing: true,
                  current: currentIndex,
                  total,
                  percent,
                  bandName: cb.name || 'Banda'
                });
              } catch (e) {}
            }
            try {
              await this.pullBandFromCloud(localBandId, cb);
            } catch (pullErr) {
              console.log('Error pulling band data for new band:', cb.name, pullErr);
            } finally {
              if (onProgress) {
                try {
                  onProgress({
                    bandId: localBandId,
                    isSyncing: false,
                    current: currentIndex,
                    total,
                    percent,
                    bandName: cb.name || 'Banda'
                  });
                } catch (e) {}
              }
            }
            importedOrUpdatedCount++;
          } else {
            // Band already exists locally
            if (!local.cloudId || Number(local.cloudId) !== Number(cb.id)) {
              await this.updateCloudInfo(
                localBandId,
                cb.id,
                local.cloudVersion || 0,
                local.lastSyncedAt || new Date().toISOString(),
                cb.isNetworkVisible ? 1 : (local.isNetworkVisible ? 1 : 0),
                false
              );
            }
            if (cb.syncDataJson && !local.syncDataJson) {
              await this.updateBandSyncDataJson(localBandId, cb.syncDataJson);
            }

            // Altera��es locais pendentes (ensaios, pagamentos de cach� etc.) precisam subir ANTES de qualquer pull,
            // sen�o o snapshot da nuvem sobrescreve e os dados somem
            if (Number(local.hasLocalChanges) === 1) {
              try {
                await this.syncBandToCloud(localBandId, false);
              } catch (pushErr) {
                console.log('Push pendente falhou; pull ignorado para preservar dados locais:', cb.name, pushErr?.message);
                importedOrUpdatedCount++;
                continue;
              }
              const refreshed = await this.getBandById(localBandId);
              if (refreshed && Number(refreshed.hasLocalChanges) === 1) {
                importedOrUpdatedCount++;
                continue;
              }
              if (refreshed) local = refreshed;
            }

            // If remote version changed, forced, or never synced, pull updates
            const remoteVer = cb.version || 0;
            const localVer = local.cloudVersion || 0;
            if (force || remoteVer !== localVer || !local.lastSyncedAt || cb.lastSyncedAt !== local.lastSyncedAt || !local.syncDataJson) {
              if (onProgress) {
                try {
                  onProgress({
                    bandId: localBandId,
                    isSyncing: true,
                    current: currentIndex,
                    total,
                    percent,
                    bandName: cb.name || 'Banda'
                  });
                } catch (e) {}
              }
              try {
                await this.pullBandFromCloud(localBandId, cb);
              } catch (pullErr) {
                console.log('Error pulling band update for:', cb.name, pullErr);
              } finally {
                if (onProgress) {
                  try {
                    onProgress({
                      bandId: localBandId,
                      isSyncing: false,
                      current: currentIndex,
                      total,
                      percent,
                      bandName: cb.name || 'Banda'
                    });
                  } catch (e) {}
                }
              }
            }
            importedOrUpdatedCount++;
          }
        } catch (bandSyncErr) {
          console.log('Error syncing individual cloud band:', cb?.name, bandSyncErr);
        }
      }

      return { success: true, count: importedOrUpdatedCount };
    } catch (err) {
      console.log('Error in syncAllUserBandsFromCloud:', err);
      return { success: false, error: err.message };
    }
  }
};
