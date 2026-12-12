import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from '../models/userModel.js';
import Admin from '../models/adminModel.js';
import Product from '../models/productModel.js';
import Order from '../models/orderModel.js';
import Coupon from '../models/couponModel.js';
import Expense from '../models/expenseModel.js';
const uri = new URL(process.env.MONGODB_URI);
if (process.env.XSHOP_SEED_FIXTURE !== '1' || process.env.NODE_ENV !== 'development') throw Error('Explicit development fixture opt-in required');
const fixturePassword = process.env.XSHOP_FIXTURE_PASSWORD;
if (!fixturePassword || fixturePassword.length < 12) throw Error('Provide a fixture-only password of 12 or more characters');
if (uri.hostname !== '127.0.0.1' || uri.port !== '27029' || uri.pathname !== '/xshop') throw Error('Use ephemeral local test Mongo only');
await mongoose.connect(uri.href, { dbName: 'xshop' });
try {
  if ((await Promise.all([User, Admin, Product, Order, Coupon, Expense].map(Model => Model.exists({})))).some(Boolean)) {
    throw Error('Refusing to seed a nonempty database');
  }
  const password = await bcrypt.hash(fixturePassword, 10);
  const address = { firstName:'Demo', lastName:'Customer', email:'shopper@example.test', street:'Test Lane', city:'Hyderabad', state:'Telangana', zipcode:'500001', country:'India', phone:'9999999999' };
  const shopper = await User.create({ name:'Demo Customer', email:address.email, password, addresses:[{...address,id:'addr_fixture'},{...address,id:'addr_other',type:'Work',street:'Second Street',city:'Vijayawada',zipcode:'520001'}] });
  await Admin.create({ name:'Viewer Fixture', email:'viewer@example.test', password, role:'Viewer' });
  const now = Date.now();
  const products = await Product.create(['Women','Men','Kids'].flatMap((category, index) => ['Topwear','Bottomwear','Winterwear'].map((subCategory, offset) => ({
    name:`Fixture ${category} ${subCategory}`, description:'An isolated test catalog product.', category, subCategory, price:(index+1)*1000+offset*250, sizes:['S','M','L'], image:[`/fixture-product-${category.toLowerCase()}.webp`], bestseller:offset===0, soldOut:offset===2, date:now-index*86400000-offset,
  }))));
  await Coupon.create({ code:'FIXTURE10', discountType:'percent', discountValue:10, limit:20 });
  await Expense.create({ category:'Marketing', amount:250, note:'Isolated fixture only' });
  const product = products[0];
  await Order.create({ userId:String(shopper._id), items:[{_id:String(product._id),name:product.name,price:product.price,size:'M',quantity:1,image:product.image}], amount:product.price+10, address, paymentMethod:'COD', payment:true, status:'Delivered', date:now-86400000 });
  console.log(JSON.stringify({productId:String(product._id),customer:address.email,viewer:'viewer@example.test'}));
} finally { await mongoose.disconnect(); }
