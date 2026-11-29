const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "database.json");

app.use(express.json({ limit: "5mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Initial Database Seed
const INITIAL_DB = {
  settings: {
    siteName: "Amazon watch",
    usdtAddress: "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE",
    ecocashNumber: "0771451899",
    ecocashName: "Sarudzai Katabvu",
    minWithdraw: 3.0,
    weekendSurveyBonus: 2.0,
    refL1: 8,
    refL2: 3,
    refL3: 2,
    scheduleOverride: "auto" // "auto" | "mon_wed" | "thu_fri" | "weekend"
  },
  levels: [
    { id: 0, name: "Internship", badge: "FREE • TRIAL", cost: 0, dailyEarn: 0.30, perTask: 0.15, adsPerDay: 2, durationDays: 3, isInternship: true },
    { id: 1, name: "Starter", badge: "POPULAR START", cost: 5, dailyEarn: 0.85, perTask: 0.28, adsPerDay: 3, durationDays: 365, isInternship: false },
    { id: 2, name: "Level 1", badge: "VIP JOB", cost: 15, dailyEarn: 2.55, perTask: 0.63, adsPerDay: 4, durationDays: 365, isInternship: false },
    { id: 3, name: "Level 2", badge: "VIP JOB", cost: 30, dailyEarn: 5.00, perTask: 1.00, adsPerDay: 5, durationDays: 365, isInternship: false },
    { id: 4, name: "Level 3", badge: "VIP JOB", cost: 50, dailyEarn: 8.50, perTask: 1.70, adsPerDay: 5, durationDays: 365, isInternship: false },
    { id: 5, name: "Level 4", badge: "VIP JOB", cost: 80, dailyEarn: 12.00, perTask: 2.00, adsPerDay: 6, durationDays: 365, isInternship: false },
    { id: 6, name: "Level 5", badge: "VIP JOB", cost: 100, dailyEarn: 13.00, perTask: 1.85, adsPerDay: 7, durationDays: 365, isInternship: false },
    { id: 7, name: "Level 6", badge: "VIP JOB", cost: 250, dailyEarn: 35.00, perTask: 4.38, adsPerDay: 8, durationDays: 365, isInternship: false },
    { id: 8, name: "Level 7", badge: "VIP JOB", cost: 500, dailyEarn: 45.00, perTask: 5.00, adsPerDay: 9, durationDays: 365, isInternship: false },
    { id: 9, name: "Level 8", badge: "VIP JOB", cost: 1000, dailyEarn: 70.00, perTask: 7.00, adsPerDay: 10, durationDays: 365, isInternship: false },
    { id: 10, name: "Level 9", badge: "VIP JOB", cost: 10000, dailyEarn: 500.00, perTask: 45.45, adsPerDay: 11, durationDays: 365, isInternship: false },
    { id: 11, name: "Level 10", badge: "VIP JOB", cost: 15000, dailyEarn: 450.00, perTask: 37.50, adsPerDay: 12, durationDays: 365, isInternship: false }
  ],
  banners: [
    {
      id: "b1",
      title: "Amazon watch VIP Promo • Earn Up To $500/Day!",
      subtitle: "Unlock Level 1 to Level 10 (365 Days Validity) via USDT or EcoCash.",
      imageUrl: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=900&q=80"
    },
    {
      id: "b2",
      title: "Invite Friends & Earn 8% + 3% + 2% Commission",
      subtitle: "Instant team bonuses credited on every approved member deposit.",
      imageUrl: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80"
    }
  ],
  users: [
    {
      id: "admin-1",
      name: "Admin Prince Tee",
      phone: "0776901527",
      password: "realprincetee",
      isAdmin: true,
      refCode: "PRINCE01",
      invitedBy: null,
      cashWallet: 500.0,
      bonusWallet: 25.0,
      promoterSalary: 0.0,
      activeLevelId: 11,
      levelActivatedAt: Date.now(),
      adsWatchedToday: 0,
      lastTaskDate: new Date().toDateString(),
      surveysCompletedToday: false,
      savedEcocash: "0776901527",
      savedUsdt: ""
    }
  ],
  transactions: [],
  messages: [
    {
      id: "m1",
      userPhone: "0776901527",
      userName: "System Welcome",
      sender: "admin",
      text: "Welcome to Amazon watch Support! Message us anytime for deposit, withdrawal, or VIP assistance.",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }
  ]
};

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_DB, null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function normalizePhone(p) {
  return String(p || "").replace(/\s+/g, "").trim();
}

// ==========================================
// AUTHENTICATION
// ==========================================
app.post("/api/register", (req, res) => {
  const { name, phone, password, refCode } = req.body;
  const cleanPhone = normalizePhone(phone);
  if (!name || !cleanPhone || !password) {
    return res.status(400).json({ error: "Name, phone number, and password are required." });
  }
  const db = readDB();
  if (db.users.find(u => u.phone === cleanPhone)) {
    return res.status(400).json({ error: "Phone number already registered. Please log in." });
  }

  let inviterPhone = null;
  if (refCode) {
    const inviter = db.users.find(u => u.refCode.toLowerCase() === refCode.trim().toLowerCase());
    if (inviter) inviterPhone = inviter.phone;
  }

  const newUser = {
    id: "u-" + Date.now(),
    name: name.trim(),
    phone: cleanPhone,
    password,
    isAdmin: cleanPhone === "0776901527",
    refCode: "AW" + Math.random().toString(36).substring(2, 8).toUpperCase(),
    invitedBy: inviterPhone,
    cashWallet: 0.0,
    bonusWallet: 0.0,
    promoterSalary: 0.0,
    activeLevelId: 0,
    levelActivatedAt: Date.now(),
    adsWatchedToday: 0,
    lastTaskDate: new Date().toDateString(),
    surveysCompletedToday: false,
    savedEcocash: cleanPhone,
    savedUsdt: ""
  };

  db.users.push(newUser);
  writeDB(db);
  res.json({ user: newUser });
});

app.post("/api/login", (req, res) => {
  const { phone, password } = req.body;
  const cleanPhone = normalizePhone(phone);
  const db = readDB();
  const user = db.users.find(u => u.phone === cleanPhone && u.password === password);
  if (!user) {
    return res.status(401).json({ error: "Invalid phone number or password." });
  }
  res.json({ user });
});

// ==========================================
// GET APP STATE
// ==========================================
app.get("/api/state/:phone", (req, res) => {
  const cleanPhone = normalizePhone(req.params.phone);
  const db = readDB();
  const user = db.users.find(u => u.phone === cleanPhone);
  if (!user) return res.status(404).json({ error: "User not found" });

  const today = new Date().toDateString();
  if (user.lastTaskDate !== today) {
    user.adsWatchedToday = 0;
    user.surveysCompletedToday = false;
    user.lastTaskDate = today;
    writeDB(db);
  }

  const activeLvl = db.levels.find(l => l.id === user.activeLevelId) || db.levels[0];
  const daysElapsed = (Date.now() - user.levelActivatedAt) / (1000 * 60 * 60 * 24);
  const levelExpired = daysElapsed > activeLvl.durationDays;

  const l1 = db.users.filter(u => u.invitedBy === user.phone);
  const l1Phones = l1.map(u => u.phone);
  const l2 = db.users.filter(u => l1Phones.includes(u.invitedBy));
  const l2Phones = l2.map(u => u.phone);
  const l3 = db.users.filter(u => l2Phones.includes(u.invitedBy));

  res.json({
    user,
    settings: db.settings,
    levels: db.levels,
    banners: db.banners,
    levelExpired,
    daysRemaining: Math.max(0, Math.ceil(activeLvl.durationDays - daysElapsed)),
    team: {
      l1: l1.map(u => ({ name: u.name, phone: u.phone, level: "L1", activeLevelId: u.activeLevelId })),
      l2: l2.map(u => ({ name: u.name, phone: u.phone, level: "L2", activeLevelId: u.activeLevelId })),
      l3: l3.map(u => ({ name: u.name, phone: u.phone, level: "L3", activeLevelId: u.activeLevelId }))
    },
    transactions: db.transactions.filter(t => t.userPhone === user.phone),
    messages: user.isAdmin ? db.messages : db.messages.filter(m => m.userPhone === user.phone),
    allTransactions: user.isAdmin ? db.transactions : [],
    allUsers: user.isAdmin ? db.users.map(u => ({
      name: u.name, phone: u.phone, cashWallet: u.cashWallet, bonusWallet: u.bonusWallet, activeLevelId: u.activeLevelId
    })) : []
  });
});

// ==========================================
// TASKS & VIP
// ==========================================
app.post("/api/complete-ad", (req, res) => {
  const { phone } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.phone === normalizePhone(phone));
  if (!user) return res.status(404).json({ error: "User not found" });

  const lvl = db.levels.find(l => l.id === user.activeLevelId) || db.levels[0];
  const daysElapsed = (Date.now() - user.levelActivatedAt) / (1000 * 60 * 60 * 24);
  if (daysElapsed > lvl.durationDays) {
    return res.status(400).json({ error: "Your level has expired. Please upgrade to continue." });
  }
  if (user.adsWatchedToday >= lvl.adsPerDay) {
    return res.status(400).json({ error: "Daily video ad limit reached!" });
  }

  const reward = Number(lvl.perTask);
  user.cashWallet = +(user.cashWallet + reward).toFixed(2);
  user.adsWatchedToday += 1;

  db.transactions.unshift({
    id: "AD-" + Math.floor(10000 + Math.random() * 90000),
    userPhone: user.phone,
    userName: user.name,
    type: "Video Ad Reward",
    method: "Task",
    amount: reward,
    status: "Approved",
    date: new Date().toLocaleString()
  });

  writeDB(db);
  res.json({ success: true, reward });
});

app.post("/api/complete-survey", (req, res) => {
  const { phone } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.phone === normalizePhone(phone));
  if (!user) return res.status(404).json({ error: "User not found" });
  if (user.surveysCompletedToday) {
    return res.status(400).json({ error: "Weekend survey already completed today." });
  }

  const reward = Number(db.settings.weekendSurveyBonus || 2.0);
  user.bonusWallet = +(user.bonusWallet + reward).toFixed(2);
  user.surveysCompletedToday = true;

  db.transactions.unshift({
    id: "SRV-" + Math.floor(10000 + Math.random() * 90000),
    userPhone: user.phone,
    userName: user.name,
    type: "Weekend Survey Bonus",
    method: "Survey",
    amount: reward,
    status: "Approved",
    date: new Date().toLocaleString()
  });

  writeDB(db);
  res.json({ success: true, reward });
});

app.post("/api/unlock-level", (req, res) => {
  const { phone, levelId } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.phone === normalizePhone(phone));
  const target = db.levels.find(l => l.id === Number(levelId));
  if (!user || !target) return res.status(404).json({ error: "Invalid request" });

  if (user.cashWallet < target.cost) {
    return res.status(400).json({ error: `Insufficient Cash Wallet ($${user.cashWallet.toFixed(2)}). Please deposit first.` });
  }

  user.cashWallet = +(user.cashWallet - target.cost).toFixed(2);
  user.activeLevelId = target.id;
  user.levelActivatedAt = Date.now();
  user.adsWatchedToday = 0;

  db.transactions.unshift({
    id: "VIP-" + Math.floor(10000 + Math.random() * 90000),
    userPhone: user.phone,
    userName: user.name,
    type: `Unlocked ${target.name}`,
    method: "Cash Wallet",
    amount: -target.cost,
    status: "Approved",
    date: new Date().toLocaleString()
  });

  writeDB(db);
  res.json({ success: true });
});

// ==========================================
// DEPOSITS & WITHDRAWALS
// ==========================================
app.post("/api/deposit", (req, res) => {
  const { phone, method, amount, reference } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.phone === normalizePhone(phone));
  const amt = parseFloat(amount);
  if (!user || !amt || amt <= 0) return res.status(400).json({ error: "Invalid deposit amount" });

  db.transactions.unshift({
    id: "DEP-" + Math.floor(10000 + Math.random() * 90000),
    userPhone: user.phone,
    userName: user.name,
    type: `Deposit (${method})`,
    method,
    reference: reference || "N/A",
    amount: amt,
    status: "Pending",
    date: new Date().toLocaleString()
  });

  writeDB(db);
  res.json({ success: true });
});

app.post("/api/withdraw", (req, res) => {
  const { phone, method, amount, accountDetails } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.phone === normalizePhone(phone));
  const amt = parseFloat(amount);
  if (!user) return res.status(404).json({ error: "User not found" });

  const day = new Date().getDay();
  if (method === "EcoCash" && day !== 1 && day !== 3 && db.settings.scheduleOverride === "auto") {
    return res.status(400).json({ error: "EcoCash withdrawals are only open on Monday and Wednesday." });
  }
  if (!amt || amt < db.settings.minWithdraw) {
    return res.status(400).json({ error: `Minimum withdrawal is $${db.settings.minWithdraw.toFixed(2)}` });
  }
  if (amt > user.cashWallet) {
    return res.status(400).json({ error: "Insufficient Cash Wallet balance." });
  }

  user.cashWallet = +(user.cashWallet - amt).toFixed(2);
  if (method === "EcoCash") user.savedEcocash = accountDetails;
  if (method === "USDT") user.savedUsdt = accountDetails;

  db.transactions.unshift({
    id: "WDR-" + Math.floor(10000 + Math.random() * 90000),
    userPhone: user.phone,
    userName: user.name,
    type: `Withdraw (${method})`,
    method,
    reference: accountDetails,
    amount: -amt,
    status: "Pending",
    date: new Date().toLocaleString()
  });

  writeDB(db);
  res.json({ success: true });
});

// ==========================================
// MISC & ADMIN
// ==========================================
app.post("/api/bind-referral", (req, res) => {
  const { phone, memberPhone } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.phone === normalizePhone(phone));
  const member = db.users.find(u => u.phone === normalizePhone(memberPhone));
  if (!user || !member) return res.status(404).json({ error: "Member phone number not found." });
  if (member.invitedBy) return res.status(400).json({ error: "This member already has an inviter." });
  if (member.phone === user.phone) return res.status(400).json({ error: "You cannot invite yourself." });

  member.invitedBy = user.phone;
  writeDB(db);
  res.json({ success: true });
});

app.post("/api/message", (req, res) => {
  const { phone, targetUserPhone, text } = req.body;
  const db = readDB();
  const senderUser = db.users.find(u => u.phone === normalizePhone(phone));
  if (!senderUser || !text) return res.status(400).json({ error: "Message cannot be empty" });

  db.messages.push({
    id: "msg-" + Date.now(),
    userPhone: senderUser.isAdmin ? normalizePhone(targetUserPhone) : senderUser.phone,
    userName: senderUser.name,
    sender: senderUser.isAdmin ? "admin" : "user",
    text: text.trim(),
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });

  writeDB(db);
  res.json({ success: true });
});

app.post("/api/admin/tx-action", (req, res) => {
  const { adminPhone, txId, action } = req.body;
  const db = readDB();
  const admin = db.users.find(u => u.phone === normalizePhone(adminPhone) && u.isAdmin);
  if (!admin) return res.status(403).json({ error: "Unauthorized" });

  const tx = db.transactions.find(t => t.id === txId);
  if (!tx || tx.status !== "Pending") return res.status(400).json({ error: "Transaction already processed" });

  const targetUser = db.users.find(u => u.phone === tx.userPhone);
  if (action === "approve") {
    tx.status = "Approved";
    if (tx.amount > 0 && targetUser) {
      targetUser.cashWallet = +(targetUser.cashWallet + tx.amount).toFixed(2);
      const l1 = db.users.find(u => u.phone === targetUser.invitedBy);
      if (l1) {
        const c1 = +(tx.amount * (db.settings.refL1 / 100)).toFixed(2);
        l1.cashWallet = +(l1.cashWallet + c1).toFixed(2);
        const l2 = db.users.find(u => u.phone === l1.invitedBy);
        if (l2) {
          const c2 = +(tx.amount * (db.settings.refL2 / 100)).toFixed(2);
          l2.cashWallet = +(l2.cashWallet + c2).toFixed(2);
          const l3 = db.users.find(u => u.phone === l2.invitedBy);
          if (l3) {
            const c3 = +(tx.amount * (db.settings.refL3 / 100)).toFixed(2);
            l3.cashWallet = +(l3.cashWallet + c3).toFixed(2);
          }
        }
      }
    }
  } else {
    tx.status = "Rejected";
    if (tx.amount < 0 && targetUser) {
      targetUser.cashWallet = +(targetUser.cashWallet + Math.abs(tx.amount)).toFixed(2);
    }
  }

  writeDB(db);
  res.json({ success: true });
});

app.post("/api/admin/banners", (req, res) => {
  const { adminPhone, action, banner, bannerId } = req.body;
  const db = readDB();
  const admin = db.users.find(u => u.phone === normalizePhone(adminPhone) && u.isAdmin);
  if (!admin) return res.status(403).json({ error: "Unauthorized" });

  if (action === "add" && banner) {
    db.banners.unshift({ id: "b-" + Date.now(), ...banner });
  } else if (action === "delete") {
    db.banners = db.banners.filter(b => b.id !== bannerId);
  }

  writeDB(db);
  res.json({ success: true });
});

app.post("/api/admin/update-settings", (req, res) => {
  const { adminPhone, settings, levels, creditPhone, creditAmount } = req.body;
  const db = readDB();
  const admin = db.users.find(u => u.phone === normalizePhone(adminPhone) && u.isAdmin);
  if (!admin) return res.status(403).json({ error: "Unauthorized" });

  if (settings) db.settings = { ...db.settings, ...settings };
  if (levels && Array.isArray(levels)) db.levels = levels;
  if (creditPhone && creditAmount) {
    const u = db.users.find(x => x.phone === normalizePhone(creditPhone));
    if (u) u.cashWallet = +(u.cashWallet + parseFloat(creditAmount)).toFixed(2);
  }

  writeDB(db);
  res.json({ success: true });
});

app.listen(PORT, () => console.log(`Amazon watch server running on port ${PORT}`));
