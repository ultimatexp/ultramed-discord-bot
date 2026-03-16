const { supabase } = require('./supabase');

function generateId() {
  return crypto.randomUUID();
}

async function createExpense(data) {
  const id = generateId();
  const record = {
    id,
    date: data.date || new Date().toISOString().split('T')[0],
    title: data.title || '',
    category: data.category || 'Others',
    amount: data.amount || 0,
    paymentMethod: data.paymentMethod || 'Cash',
    status: data.status || 'Approved',
    payerId: data.payerId || null,
    payerName: data.payerName || null,
    notes: data.notes || null,
    payee: data.payee || null,
    receiptUrl: data.receiptUrl || null,
  };

  // Also set the date field
  if (data.date) {
    record.expense_date = data.date;
  }

  const { data: result, error } = await supabase
    .from('expenses')
    .insert(record)
    .select()
    .single();

  if (error) throw new Error(`Create expense failed: ${error.message}`);
  return result;
}

async function readExpenses(filters = {}, options = {}) {
  let query = supabase.from('expenses').select('*');

  if (filters.id) {
    query = query.eq('id', filters.id);
  }
  if (filters.date) {
    query = query.eq('date', filters.date);
  }
  if (filters.dateFrom && filters.dateTo) {
    query = query.gte('date', filters.dateFrom).lte('date', filters.dateTo);
  } else if (filters.dateFrom) {
    query = query.gte('date', filters.dateFrom);
  } else if (filters.dateTo) {
    query = query.lte('date', filters.dateTo);
  }
  if (filters.category) {
    query = query.ilike('category', `%${filters.category}%`);
  }
  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  const limit = options.limit || 10;
  query = query.limit(limit);
  query = query.order('date', { ascending: options.ascending ?? false });

  const { data, error } = await query;
  if (error) throw new Error(`Read expenses failed: ${error.message}`);
  return data;
}

async function updateExpense(filters, data) {
  if (!filters.id) throw new Error('Expense ID is required for update');

  const { data: result, error } = await supabase
    .from('expenses')
    .update(data)
    .eq('id', filters.id)
    .select()
    .single();

  if (error) throw new Error(`Update expense failed: ${error.message}`);
  return result;
}

module.exports = { createExpense, readExpenses, updateExpense };
