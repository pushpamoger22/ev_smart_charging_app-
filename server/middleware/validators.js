const { body, query, validationResult } = require('express-validator');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

const validateRegister = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  handleValidation,
];

const validateLogin = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidation,
];

const validateBooking = [
  body('stationId').notEmpty().withMessage('Station ID is required'),
  body('connectorIndex')
    .isInt({ min: 0 })
    .withMessage('Valid connector index is required'),
  body('scheduledStart')
    .isISO8601()
    .withMessage('Valid start time is required'),
  body('scheduledEnd').isISO8601().withMessage('Valid end time is required'),
  handleValidation,
];

const validateStation = [
  body('name').trim().notEmpty().withMessage('Station name is required'),
  body('address.street').trim().notEmpty().withMessage('Street is required'),
  body('address.city').trim().notEmpty().withMessage('City is required'),
  body('address.state').trim().notEmpty().withMessage('State is required'),
  body('address.zipCode').trim().notEmpty().withMessage('Zip code is required'),
  body('location.coordinates')
    .isArray({ min: 2, max: 2 })
    .withMessage('Coordinates [lng, lat] are required'),
  body('pricing.perKwh')
    .isFloat({ min: 0 })
    .withMessage('Valid price per kWh is required'),
  body('maxCapacity')
    .isFloat({ min: 0 })
    .withMessage('Valid max capacity is required'),
  handleValidation,
];

module.exports = {
  validateRegister,
  validateLogin,
  validateBooking,
  validateStation,
};
