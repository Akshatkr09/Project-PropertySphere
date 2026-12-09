import bcrypt from 'bcryptjs';
import { prisma } from '../src/prisma';
async function main(){
 const passwordHash=await bcrypt.hash('DemoPass!2026',12);
 const owner=await prisma.user.upsert({where:{email:'owner@demo.propertysphere.test'},update:{},create:{email:'owner@demo.propertysphere.test',passwordHash,fullName:'Demo Property Owner',role:'OWNER'}});
 const tenant=await prisma.user.upsert({where:{email:'tenant@demo.propertysphere.test'},update:{},create:{email:'tenant@demo.propertysphere.test',passwordHash,fullName:'Demo Tenant',role:'TENANT'}});
 const facility=await prisma.user.upsert({where:{email:'facility@demo.propertysphere.test'},update:{},create:{email:'facility@demo.propertysphere.test',passwordHash,fullName:'Demo Facility Manager',role:'FACILITY_MANAGER'}});
 const property=await prisma.property.upsert({where:{id:'00000000-0000-4000-8000-000000000101'},update:{},create:{id:'00000000-0000-4000-8000-000000000101',ownerId:owner.id,title:'The Courtyard Residences',description:'Comfortable, light-filled homes in a quiet residential neighbourhood with easy access to everyday conveniences.',propertyType:'APARTMENT',addressLine:'Boring Road, Patna',city:'Patna',state:'Bihar',postalCode:'800001',status:'PUBLISHED'}});
 const unit=await prisma.unit.upsert({where:{id:'00000000-0000-4000-8000-000000000201'},update:{},create:{id:'00000000-0000-4000-8000-000000000201',propertyId:property.id,unitNumber:'A-101',bedrooms:2,bathrooms:2,areaSqft:1120,monthlyRent:18000,depositAmount:36000}});
 await prisma.listing.upsert({where:{id:'00000000-0000-4000-8000-000000000301'},update:{},create:{id:'00000000-0000-4000-8000-000000000301',unitId:unit.id,headline:'The Courtyard Residences - A-101',description:property.description,rent:18000,availableFrom:new Date()}});
 const p2=await prisma.property.upsert({where:{id:'00000000-0000-4000-8000-000000000102'},update:{},create:{id:'00000000-0000-4000-8000-000000000102',ownerId:owner.id,title:'Riverbend House',description:'A well-maintained rental home with a practical layout and nearby services.',propertyType:'HOUSE',addressLine:'Kankarbagh, Patna',city:'Patna',state:'Bihar',postalCode:'800020',status:'PUBLISHED'}});
 const unit2=await prisma.unit.upsert({where:{id:'00000000-0000-4000-8000-000000000202'},update:{},create:{id:'00000000-0000-4000-8000-000000000202',propertyId:p2.id,unitNumber:'B-01',bedrooms:3,bathrooms:2,areaSqft:1450,monthlyRent:24000,depositAmount:48000}});
 await prisma.listing.upsert({where:{id:'00000000-0000-4000-8000-000000000302'},update:{},create:{id:'00000000-0000-4000-8000-000000000302',unitId:unit2.id,headline:'Riverbend House - B-01',description:p2.description,rent:24000,availableFrom:new Date()}});
 await prisma.maintenanceRequest.upsert({where:{id:'00000000-0000-4000-8000-000000000401'},update:{},create:{id:'00000000-0000-4000-8000-000000000401',propertyId:property.id,unitId:unit.id,tenantId:tenant.id,assignedTo:facility.id,title:'Kitchen tap needs attention',description:'The kitchen tap is leaking around the base and needs inspection.',priority:'NORMAL',status:'ASSIGNED'}});
 console.log('Seed data ready. Demo accounts: owner@demo.propertysphere.test, tenant@demo.propertysphere.test, facility@demo.propertysphere.test');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>prisma.$disconnect());
