const { supabase } = require('./supabase');

function generateId() {
  return crypto.randomUUID();
}

async function createAppointment(data) {
  const id = generateId();
  const record = {
    id,
    patientId: data.patientId || null,
    patientName: data.patientName || '',
    dateTime: data.dateTime || '',
    doctor: data.doctor || '',
    doctorId: data.doctorId || '',
    status: data.status || 'Scheduled',
    notes: data.notes || null,
    entityType: data.entityType || 'patient',
    serviceType: data.serviceType || null,
    serviceDetails: data.serviceDetails || null,
  };

  // Also set the timestamptz field
  if (data.dateTime) {
    record.appointment_datetime = new Date(data.dateTime).toISOString();
  }

  const { data: result, error } = await supabase
    .from('appointments')
    .insert(record)
    .select()
    .single();

  if (error) throw new Error(`Create appointment failed: ${error.message}`);
  return result;
}

async function readAppointments(filters = {}, options = {}) {
  let query = supabase.from('appointments').select('*');

  if (filters.id) {
    query = query.eq('id', filters.id);
  }
  if (filters.date) {
    // Match appointments on a specific date (dateTime starts with YYYY-MM-DD)
    query = query.ilike('dateTime', `${filters.date}%`);
  }
  if (filters.patientName) {
    query = query.ilike('patientName', `%${filters.patientName}%`);
  }
  if (filters.status) {
    query = query.eq('status', filters.status);
  }
  if (filters.doctorId) {
    query = query.eq('doctorId', filters.doctorId);
  }

  const limit = options.limit || 10;
  query = query.limit(limit);
  query = query.order('dateTime', { ascending: options.ascending ?? true });

  const { data, error } = await query;
  if (error) throw new Error(`Read appointments failed: ${error.message}`);
  return data;
}

async function updateAppointment(filters, data) {
  if (!filters.id) throw new Error('Appointment ID is required for update');

  if (data.dateTime) {
    data.appointment_datetime = new Date(data.dateTime).toISOString();
  }

  const { data: result, error } = await supabase
    .from('appointments')
    .update(data)
    .eq('id', filters.id)
    .select()
    .single();

  if (error) throw new Error(`Update appointment failed: ${error.message}`);
  return result;
}

module.exports = { createAppointment, readAppointments, updateAppointment };
