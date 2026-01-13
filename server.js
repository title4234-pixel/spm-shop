const express = require('express');
const mongoose = require('mongoose');
const app = express();
app.use(express.json());
app.use(express.static('.'));

mongoose.connect('mongodb://localhost:27017/spm_real_db');

// Schema สำหรับ User
const User = mongoose.model('User', {
    email: String,
    name: String,
    balance: { type: Number, default: 0 }
});

// Schema สำหรับสินค้า (แยก Stock ออกมาเพื่อให้ตัดสต็อกได้)
const Product = mongoose.model('Product', {
    name: String,
    price: Number,
    category: String,
    subCategory: String,
    stock: [{ 
        accountData: String, // ไอดี:รหัสผ่าน
        isSold: { type: Boolean, default: false }
    }]
});

// API: Sync ข้อมูลผู้ใช้หลัง Login
app.post('/api/sync-user', async (req, res) => {
    const { email, name } = req.body;
    let user = await User.findOne({ email });
    if (!user) {
        user = new User({ email, name });
        await user.save();
    }
    res.json(user);
});

// API: ซื้อสินค้าแบบตัดสต็อก
app.post('/api/buy-product', async (req, res) => {
    const { productId, userEmail } = req.body;
    const user = await User.findOne({ email: userEmail });
    const product = await Product.findById(productId);

    if (!user || user.balance < product.price) return res.status(400).json({ message: "ยอดเงินไม่พอ" });

    // ค้นหาไอดีที่ยังไม่ถูกขาย
    const availableItem = product.stock.find(item => !item.isSold);
    if (!availableItem) return res.status(400).json({ message: "สินค้าหมดชั่วคราว" });

    // หักเงินและทำเครื่องหมายว่าขายแล้ว
    user.balance -= product.price;
    availableItem.isSold = true;
    
    await user.save();
    await product.save();

    res.json({ message: "ซื้อสำเร็จ!", account: availableItem.accountData });
});

// API: เติมเงิน (ระบบ Manual หรือใช้ API ผู้ให้บริการเช็คซอง)
app.post('/api/topup-gift', async (req, res) => {
    const { giftLink, userEmail } = req.body;
    // สำหรับการเริ่มต้น แนะนำให้บันทึกลงฐานข้อมูลเพื่อให้แอดมินกดยืนยัน หรือเชื่อม API เช็คซองที่นี่
    console.log(`ตรวจสอบซองจาก: ${userEmail} ลิงก์: ${giftLink}`);
    res.json({ message: "ระบบกำลังตรวจสอบซองของขวัญของท่าน" });
});

app.listen(3000, () => console.log('🚀 SPM Shop Real System on port 3000'));