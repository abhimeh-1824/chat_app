import logger from 'jet-logger';
import { Env } from './common/constants/env.constants.ts';
import FirebaseDb from './db/firebase.db.ts';
import Database from './db/sql.db.ts';
import server from './server.ts';
// ========================================================================= //
//                                 CONSTANTS                                 //
// ========================================================================= //
const SERVER_START_MESSAGE = `Express server started on port: ${Env.PORT}`;
// ========================================================================= //
//                                   EXEC                                    //
// ========================================================================= //
try {
    await Database.checkConnection();
    logger.info('SQL database connection verified; Drizzle is ready.');
}
catch (error) {
    logger.err('PostgreSQL startup check failed; server was not started.');
    logger.err(error, true);
    process.exitCode = 1;
    throw error;
}
try {
    await FirebaseDb.checkConnection();
    logger.info('Firebase Firestore connection verified; Firebase is ready.');
}
catch (error) {
    logger.err('Firebase startup check failed; server was not started.');
    logger.err(error, true);
    process.exitCode = 1;
    throw error;
}
// Start the server
server.listen(Env.PORT, (err) => {
    if (!!err) {
        logger.err(err.message);
    }
    else {
        logger.info(SERVER_START_MESSAGE);
    }
});
