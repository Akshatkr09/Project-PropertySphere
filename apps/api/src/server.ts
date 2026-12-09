import { app } from './app';
import { config } from './config';
import { prisma } from './prisma';
const server = app.listen(config.port, () => console.log(JSON.stringify({level:'info',message:'PropertySphere API listening',port:config.port})));
let shuttingDown = false;
async function shutdown(signal:string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(JSON.stringify({level:'info',message:'Graceful shutdown',signal}));
  server.close(async () => { await prisma.$disconnect(); process.exit(0); });
  setTimeout(()=>process.exit(1),10000).unref();
}
process.on('SIGTERM',()=>void shutdown('SIGTERM'));
process.on('SIGINT',()=>void shutdown('SIGINT'));
