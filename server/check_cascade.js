const { query } = require('./src/db');
(async () => {
   try {
     const res = await query(`SELECT constraint_name, delete_rule FROM user_constraints WHERE table_name = 'COMPLAINT' AND constraint_type = 'R'`);
     console.log("COMPLAINT constraints: ", res.rows);
     const res2 = await query(`SELECT constraint_name, delete_rule FROM user_constraints WHERE table_name = 'FIR' AND constraint_type = 'R'`);
     console.log("FIR constraints: ", res2.rows);
   } catch(e) {
     console.error(e);
   }
   process.exit(0);
})();
