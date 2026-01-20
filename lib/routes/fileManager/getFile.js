const _ = require('lodash');
const async = require('async');
const CONSTANTS = require('../../const')
const MESSAGES = require('../../message');

const MediaFile = require('../../models/mediafile')
const tool = require('../../utils/tool');

module.exports = (req, res) => {

  const id = _.get(req, 'body.id', '');

  const checkParams = (next) => {

    if (!id) {
      return next({
        code: CONSTANTS.CODE.WRONG_PARAMS
      })
    }

    next();
  }

  const getFile = (next) => {

    MediaFile
      .findOne({
        _id: id,
        status: 1
      })
      .populate('uploader', 'name')
      .lean()
      .exec((err, result) => {
        if (err) {
          return next(err)
        }

        next(null, {
          code: CONSTANTS.CODE.SUCCESS,
          data: result
        });
      })
  }

  async.waterfall([
    checkParams,
    getFile
  ], (err, data) => {
    if (_.isError(err)) {
      logger.logError([err], req.originalUrl, req.body);
    }

    err && _.isError(err) && (data = {
      code: CONSTANTS.CODE.SYSTEM_ERROR,
      message: MESSAGES.SYSTEM.ERROR,
      error: err
    });

    if (err || data) {
      return res.json(err || data);
    }
  })
}
