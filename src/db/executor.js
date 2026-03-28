const { createPatient, readPatients, updatePatient } = require('./patients');
const { createAppointment, readAppointments, updateAppointment } = require('./appointments');
const { createInventoryItem, readInventory, updateInventory } = require('./inventory');
const { createExpense, readExpenses, updateExpense } = require('./expenses');

/**
 * Execute a database action based on AI-classified intent
 * @param {object} intent - The structured intent from Gemini
 * @returns {Promise<{success: boolean, data: any, message: string}>}
 */
async function executeAction(intent) {
  const { action, entity, data, filters, options } = intent;

  // Handle clarification needed
  if (intent.clarification_needed) {
    return {
      success: false,
      type: 'clarification',
      message: intent.message || 'กรุณาให้ข้อมูลเพิ่มเติม (Please provide more details)',
    };
  }

  try {
    let result;

    // Handle OCR document mapping
    if (data && data.document_url) {
      if (entity === 'expenses') {
        data.receiptUrl = data.document_url;
      }
      // Add more mappings here as needed, or just let them pass if columns match
    }

    switch (entity) {
      case 'patients':
        switch (action) {
          case 'create':
            result = await createPatient(data);
            return { success: true, type: 'create', entity, data: result, message: `✅ สร้างคนไข้สำเร็จ! HN: ${result.hn}` };
          case 'read':
            result = await readPatients(filters, options);
            return { success: true, type: 'read', entity, data: result, message: `🔍 พบคนไข้ ${result.length} รายการ` };
          case 'update':
            result = await updatePatient(filters, data);
            return { success: true, type: 'update', entity, data: result, message: `✅ อัพเดทคนไข้สำเร็จ!` };
        }
        break;

      case 'appointments':
        switch (action) {
          case 'create':
            result = await createAppointment(data);
            return { success: true, type: 'create', entity, data: result, message: `✅ สร้างนัดหมายสำเร็จ!` };
          case 'read':
            result = await readAppointments(filters, options);
            return { success: true, type: 'read', entity, data: result, message: `📅 พบนัดหมาย ${result.length} รายการ` };
          case 'update':
            result = await updateAppointment(filters, data);
            return { success: true, type: 'update', entity, data: result, message: `✅ อัพเดทนัดหมายสำเร็จ!` };
        }
        break;

      case 'inventory':
        switch (action) {
          case 'create':
            result = await createInventoryItem(data);
            return { success: true, type: 'create', entity, data: result, message: `✅ เพิ่มรายการสำเร็จ!` };
          case 'read':
            result = await readInventory(filters, options);
            return { success: true, type: 'read', entity, data: result, message: `📦 พบสินค้า ${result.length} รายการ` };
          case 'update':
            result = await updateInventory(filters, data);
            return { success: true, type: 'update', entity, data: result, message: `✅ อัพเดทสินค้าสำเร็จ!` };
        }
        break;

      case 'expenses':
        switch (action) {
          case 'create':
            result = await createExpense(data);
            return { success: true, type: 'create', entity, data: result, message: `✅ บันทึกค่าใช้จ่ายสำเร็จ!` };
          case 'read':
            result = await readExpenses(filters, options);
            return { success: true, type: 'read', entity, data: result, message: `💰 พบค่าใช้จ่าย ${result.length} รายการ` };
          case 'update':
            result = await updateExpense(filters, data);
            return { success: true, type: 'update', entity, data: result, message: `✅ อัพเดทค่าใช้จ่ายสำเร็จ!` };
        }
        break;
    }

    return {
      success: false,
      type: 'error',
      message: `❌ ไม่รองรับ action "${action}" สำหรับ "${entity}"`,
    };
  } catch (error) {
    console.error(`Execute action error:`, error.message);
    return {
      success: false,
      type: 'error',
      message: `❌ เกิดข้อผิดพลาด: ${error.message}`,
    };
  }
}

module.exports = { executeAction };
