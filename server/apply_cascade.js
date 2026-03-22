const { query } = require('./src/db');

async function applyCascade() {
  try {
    console.log('Finding foreign key constraints referencing Citizen and Complaint...');

    // 1. Find the primary key constraints of Citizen and Complaint
    const pkRes = await query(`
      SELECT table_name, constraint_name 
      FROM user_constraints 
      WHERE table_name IN ('CITIZEN', 'COMPLAINT') AND constraint_type = 'P'
    `);
    
    let citizenPk = null;
    let complaintPk = null;
    pkRes.rows.forEach(row => {
      if (row.TABLE_NAME === 'CITIZEN') citizenPk = row.CONSTRAINT_NAME;
      if (row.TABLE_NAME === 'COMPLAINT') complaintPk = row.CONSTRAINT_NAME;
    });

    if (!citizenPk || !complaintPk) {
      console.error('Could not find primary keys for CITIZEN or COMPLAINT.');
      process.exit(1);
    }
    
    console.log(`Citizen PK: ${citizenPk}, Complaint PK: ${complaintPk}`);

    // 2. Find foreign keys referencing these PKs
    const fkRes = await query(`
      SELECT a.table_name, a.constraint_name, c.column_name, a.r_constraint_name
      FROM user_constraints a
      JOIN user_cons_columns c ON a.constraint_name = c.constraint_name
      WHERE a.constraint_type = 'R'
      AND a.r_constraint_name IN (:citPk, :compPk)
    `, { citPk: citizenPk, compPk: complaintPk });

    console.log('Found constraints:', fkRes.rows);

    for (const row of fkRes.rows) {
      const tableName = row.TABLE_NAME;
      const constraintName = row.CONSTRAINT_NAME;
      const columnName = row.COLUMN_NAME;
      const rConstraintName = row.R_CONSTRAINT_NAME;

      const refTable = rConstraintName === citizenPk ? 'CITIZEN' : 'COMPLAINT';
      const refCol = rConstraintName === citizenPk ? 'CITIZEN_ID' : 'COMPLAINT_ID';

      console.log(`Dropping constraint ${constraintName} on ${tableName}...`);
      await query(`ALTER TABLE ${tableName} DROP CONSTRAINT ${constraintName}`);

      console.log(`Re-adding constraint on ${tableName}(${columnName}) -> ${refTable}(${refCol}) with ON DELETE CASCADE...`);
      await query(`
        ALTER TABLE ${tableName} 
        ADD CONSTRAINT ${constraintName} 
        FOREIGN KEY (${columnName}) 
        REFERENCES ${refTable}(${refCol}) ON DELETE CASCADE
      `);
      
      console.log(`Successfully applied ON DELETE CASCADE for ${tableName}.${columnName}`);
    }

    console.log('Cascade delete applied successfully!');
  } catch (e) {
    console.error('Error applying cascade:', e);
  }
  process.exit(0);
}

applyCascade();
