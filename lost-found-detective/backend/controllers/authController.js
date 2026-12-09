const crypto = require('crypto');
const User = require('../models/User');
const { signToken } = require('../middleware/auth');

const setAuthCookie = (res, token) => {
  res.cookie('lfd_jwt', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
};

const sanitizeUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  registrationNumber: u.registrationNumber || u.contactInfo?.campusId || '',
  department: u.department || u.contactInfo?.department || '',
  yearOfStudy: u.yearOfStudy || '',
  contactInfo: u.contactInfo,
  isActive: u.isActive,
  isDemo: u.isDemo,
  createdAt: u.createdAt,
});

exports.register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      confirmPassword,
      registrationNumber,
      department,
      yearOfStudy,
      contactInfo,
    } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Password and confirm password do not match.' });
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const regNo = String(registrationNumber || contactInfo?.campusId || '').trim().toUpperCase();
    const dept = String(department || contactInfo?.department || '').trim();
    const year = String(yearOfStudy || '').trim();

    // Security: public self-registration always assigns 'student' role
    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      password,
      role: 'student',
      registrationNumber: regNo,
      department: dept,
      yearOfStudy: year,
      contactInfo: {
        ...(contactInfo || {}),
        campusId: regNo,
        department: dept,
      },
    });

    const token = signToken(user);
    setAuthCookie(res, token);
    res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, identifier, registrationNumber, password } = req.body;
    const rawId = String(identifier || email || registrationNumber || '').trim();
    if (!rawId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Registration number or email and password are required.',
      });
    }

    const query = rawId.includes('@')
      ? { email: rawId.toLowerCase() }
      : {
          $or: [
            { registrationNumber: rawId.toUpperCase() },
            { 'contactInfo.campusId': rawId.toUpperCase() },
          ],
        };

    const user = await User.findOne(query).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Please check your details.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'This account has been deactivated by an administrator.' });
    }

    const token = signToken(user);
    setAuthCookie(res, token);
    res.json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Admin email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid administrator credentials.' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Student accounts are not permitted to access the Administrator portal.',
      });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'This administrator account is inactive.' });
    }

    const token = signToken(user);
    setAuthCookie(res, token);
    res.json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.adminRegister = async (req, res, next) => {
  try {
    const { name, email, department, password, confirmPassword, setupKey } = req.body;
    const expectedKey = process.env.ADMIN_SETUP_KEY?.trim();

    if (!expectedKey) {
      return res.status(503).json({
        success: false,
        message: 'Administrator registration is disabled (ADMIN_SETUP_KEY not configured in backend/.env).',
      });
    }

    if (!setupKey || String(setupKey).trim() !== expectedKey) {
      return res.status(403).json({
        success: false,
        message: 'Invalid Administrator Setup Key. Check ADMIN_SETUP_KEY in backend/.env.',
      });
    }

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ success: false, message: 'Admin password must be at least 8 characters.' });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Password and confirm password do not match.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const dept = String(department || 'Campus Security & Administration').trim();
    const admin = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      password,
      role: 'admin',
      registrationNumber: 'ADM-AURORA',
      department: dept,
      yearOfStudy: 'Staff',
      isActive: true,
      isDemo: false,
      contactInfo: {
        campusId: 'ADM-AURORA',
        department: dept,
        preferredContact: 'email',
      },
    });

    const token = signToken(admin);
    setAuthCookie(res, token);
    res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(admin),
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = (_req, res) => {
  res.clearCookie('lfd_jwt', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
  res.json({ success: true, message: 'Logged out successfully.' });
};

exports.getMe = async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, registrationNumber, department, yearOfStudy, contactInfo } = req.body;
    const updates = {};
    if (name && String(name).trim().length >= 2) {
      updates.name = String(name).trim();
    }
    const regNo = registrationNumber !== undefined ? String(registrationNumber).trim().toUpperCase() : contactInfo?.campusId;
    const dept = department !== undefined ? String(department).trim() : contactInfo?.department;

    if (regNo !== undefined) updates.registrationNumber = String(regNo).slice(0, 40);
    if (dept !== undefined) updates.department = String(dept).slice(0, 80);
    if (yearOfStudy !== undefined) updates.yearOfStudy = String(yearOfStudy).slice(0, 40);

    if (contactInfo && typeof contactInfo === 'object') {
      updates.contactInfo = {
        phone: String(contactInfo.phone || '').slice(0, 30),
        campusId: String(regNo || contactInfo.campusId || '').slice(0, 40),
        department: String(dept || contactInfo.department || '').slice(0, 80),
        preferredContact: ['in-app', 'email', 'phone'].includes(contactInfo.preferredContact)
          ? contactInfo.preferredContact
          : 'in-app',
      };
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ success: true, user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide your registered email.' });
    }
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (user) {
      const token = crypto.randomBytes(20).toString('hex');
      user.resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');
      user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save({ validateBeforeSave: false });
    }

    // Always return generic confirmation to avoid email enumeration
    res.json({
      success: true,
      message:
        'If an account exists for that email, password reset instructions have been queued. Administrators can verify credentials in backend/.env or re-run npm run seed:admin.',
    });
  } catch (err) {
    next(err);
  }
};
