const { supabase } = require('./supabase');
const { v4: uuidv4 } = require('crypto');

function generateId() {
  return crypto.randomUUID();
}

async function createPatient(data) {
  const id = generateId();
  const record = {
    id,
    hn: `HN-${String(Date.now()).slice(-6)}`,
    nameTh: data.nameTh || '',
    name: data.name || null,
    prefix: data.prefix || null,
    contact: data.contact || null,
    dob: data.dob || null,
    gender: data.gender || null,
    nationality: data.nationality || null,
    address: data.address || null,
    bloodType: data.bloodType || null,
    nationalId: data.nationalId || null,
    passportNumber: data.passportNumber || null,
    status: 'Active',
    allergies: [],
    records: '',
    labs: '',
    membershipTier: 'None',
    walletBalance: 0,
  };

  const { data: result, error } = await supabase
    .from('patients')
    .insert(record)
    .select()
    .single();

  if (error) throw new Error(`Create patient failed: ${error.message}`);
  return result;
}

async function readPatients(filters = {}, options = {}) {
  let query = supabase.from('patients').select('*');

  if (filters.id) {
    query = query.eq('id', filters.id);
  }
  if (filters.hn) {
    query = query.eq('hn', filters.hn);
  }
  if (filters.search) {
    query = query.or(`nameTh.ilike.%${filters.search}%,name.ilike.%${filters.search}%`);
  }
  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  const limit = options.limit || 10;
  query = query.limit(limit);

  if (options.orderBy) {
    query = query.order(options.orderBy, { ascending: options.ascending ?? true });
  }

  const { data, error } = await query;
  if (error) throw new Error(`Read patients failed: ${error.message}`);
  return data;
}

async function updatePatient(filters, data) {
  if (!filters.id) throw new Error('Patient ID is required for update');

  const { data: result, error } = await supabase
    .from('patients')
    .update(data)
    .eq('id', filters.id)
    .select()
    .single();

  if (error) throw new Error(`Update patient failed: ${error.message}`);
  return result;
}

module.exports = { createPatient, readPatients, updatePatient };
