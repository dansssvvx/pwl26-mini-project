const router = require('express').Router();
const controller = require('../controllers/order.controller');
const validate = require('../middleware/validate');
const { listQuery, idParam, createBody } = require('../validators/order.validator');
const asyncHandler = require('../utils/asyncHandler');

router.get('/', validate(listQuery, 'query'), asyncHandler(controller.list));
router.get('/:id', validate(idParam, 'params'), asyncHandler(controller.detail));
router.post('/', validate(createBody), asyncHandler(controller.create));

module.exports = router;
