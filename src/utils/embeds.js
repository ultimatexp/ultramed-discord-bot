const { EmbedBuilder } = require('discord.js');
const { formatCurrency, formatDate, formatDateTime, truncate } = require('./format');

const COLORS = {
  success: 0x22c55e,  // green
  info: 0x3b82f6,     // blue
  warning: 0xf59e0b,  // amber
  error: 0xef4444,    // red
  patients: 0x8b5cf6, // purple
  appointments: 0x06b6d4, // cyan
  inventory: 0xf97316, // orange
  expenses: 0xec4899, // pink
};

const ENTITY_EMOJI = {
  patients: '🧑‍⚕️',
  appointments: '📅',
  inventory: '📦',
  expenses: '💰',
};

/**
 * Build a Discord embed for a result
 */
function buildResultEmbed(result) {
  if (!result.success && result.type === 'clarification') {
    return new EmbedBuilder()
      .setColor(COLORS.warning)
      .setTitle('❓ ต้องการข้อมูลเพิ่มเติม')
      .setDescription(result.message)
      .setTimestamp();
  }

  if (!result.success) {
    return new EmbedBuilder()
      .setColor(COLORS.error)
      .setTitle('❌ เกิดข้อผิดพลาด')
      .setDescription(result.message)
      .setTimestamp();
  }

  const emoji = ENTITY_EMOJI[result.entity] || '📋';
  const color = COLORS[result.entity] || COLORS.info;

  // CREATE / UPDATE — single item
  if (result.type === 'create' || result.type === 'update') {
    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(`${emoji} ${result.message}`)
      .setTimestamp();

    const item = result.data;
    if (item) {
      switch (result.entity) {
        case 'patients':
          embed.addFields(
            { name: 'HN', value: item.hn || '-', inline: true },
            { name: 'ชื่อ (TH)', value: item.nameTh || '-', inline: true },
            { name: 'ชื่อ (EN)', value: item.name || '-', inline: true },
            { name: '📞 เบอร์', value: item.contact || '-', inline: true },
            { name: '🩸 Blood', value: item.bloodType || '-', inline: true },
            { name: '📊 Status', value: item.status || '-', inline: true },
          );
          break;
        case 'appointments':
          embed.addFields(
            { name: '👤 คนไข้', value: item.patientName || '-', inline: true },
            { name: '👨‍⚕️ แพทย์', value: item.doctor || '-', inline: true },
            { name: '📊 สถานะ', value: item.status || '-', inline: true },
            { name: '📅 วันเวลา', value: formatDateTime(item.dateTime), inline: true },
            { name: '📝 หมายเหตุ', value: truncate(item.notes) || '-', inline: true },
          );
          break;
        case 'inventory':
          embed.addFields(
            { name: '📋 ชื่อ', value: item.name || '-', inline: true },
            { name: '🏷️ หมวด', value: item.category || '-', inline: true },
            { name: '💰 ราคาขาย', value: formatCurrency(item.sellingPrice), inline: true },
            { name: '📦 Stock', value: String(item.stock ?? '-'), inline: true },
            { name: '💵 ต้นทุน', value: formatCurrency(item.costPrice), inline: true },
            { name: '📊 สถานะ', value: item.status || '-', inline: true },
          );
          break;
        case 'expenses':
          embed.addFields(
            { name: '📋 รายการ', value: item.title || '-', inline: true },
            { name: '🏷️ หมวด', value: item.category || '-', inline: true },
            { name: '💰 จำนวน', value: formatCurrency(item.amount), inline: true },
            { name: '💳 ชำระโดย', value: item.paymentMethod || '-', inline: true },
            { name: '📅 วันที่', value: formatDate(item.date), inline: true },
            { name: '📊 สถานะ', value: item.status || '-', inline: true },
          );
          break;
      }
    }

    return embed;
  }

  // READ — list of items
  if (result.type === 'read') {
    const items = result.data || [];
    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(`${emoji} ${result.message}`)
      .setTimestamp();

    if (items.length === 0) {
      embed.setDescription('ไม่พบข้อมูล (No data found)');
      return embed;
    }

    let description = '';
    switch (result.entity) {
      case 'patients':
        items.forEach((p, i) => {
          description += `**${i + 1}.** \`${p.hn || '-'}\` ${p.nameTh || p.name || '-'} | 📞 ${p.contact || '-'}\n`;
        });
        break;
      case 'appointments':
        items.forEach((a, i) => {
          description += `**${i + 1}.** ${formatDateTime(a.dateTime)} | ${a.patientName} | 👨‍⚕️ ${a.doctor} | ${statusBadge(a.status)}\n`;
        });
        break;
      case 'inventory':
        items.forEach((item, i) => {
          const stockWarning = (item.stock !== null && item.reorderLevel !== null && item.stock <= item.reorderLevel) ? ' ⚠️' : '';
          description += `**${i + 1}.** ${item.name} | ${item.category} | ${formatCurrency(item.sellingPrice)} | Stock: ${item.stock ?? '-'}${stockWarning}\n`;
        });
        break;
      case 'expenses':
        items.forEach((e, i) => {
          description += `**${i + 1}.** ${formatDate(e.date)} | ${e.title} | ${formatCurrency(e.amount)} | 💳 ${e.paymentMethod}\n`;
        });
        break;
    }

    embed.setDescription(description.slice(0, 4000)); // Discord limit
    return embed;
  }

  // Fallback
  return new EmbedBuilder()
    .setColor(COLORS.info)
    .setTitle(`${emoji} ${result.message}`)
    .setTimestamp();
}

function statusBadge(status) {
  const badges = {
    'Scheduled': '🟡 Scheduled',
    'Confirmed': '🟢 Confirmed',
    'Completed': '✅ Completed',
    'Cancelled': '🔴 Cancelled',
    'No-Show': '⚫ No-Show',
  };
  return badges[status] || status || '-';
}

module.exports = { buildResultEmbed };
