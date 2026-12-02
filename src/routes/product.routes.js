const router = require('express').Router();
const controller = require('../controllers/product.controller');
const validate = require('../middleware/validate');
const { listQuery, idParam, createBody, updateBody } = require('../validators/product.validator');
const asyncHandler = require('../utils/asyncHandler');

router.get('/', validate(listQuery, 'query'), asyncHandler(controller.list));
router.get('/:id', validate(idParam, 'params'), asyncHandler(controller.detail));
router.post('/', validate(createBody), asyncHandler(controller.create));
router.put(
  '/:id',
  validate(idParam, 'params'),
  validate(updateBody),
  asyncHandler(controller.update)
);
router.delete('/:id', validate(idParam, 'params'), asyncHandler(controller.destroy));

module.exports = router;
