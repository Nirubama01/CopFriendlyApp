const { addOfficer } = require('./src/inMemoryStore.js');

async function test() {
  try {
    await addOfficer({ name: 'John Doe', rank: 'Inspector', stationId: '1', phone: '1234567890', password: 'pass' });
    console.log('Successfully added officer');
  } catch (e) {
    console.error('Error adding officer:', e);
  }
}

test();
