const _ = require('lodash');
const async = require('async');
const CONSTANTS = require('../../const')
const MESSAGES = require('../../message');
const fs = require('fs');
const path = require('path');
const ABSPATH = path.dirname(process.mainModule.filename);

const MediaFile = require('../../models/mediafile')
const MemberModel = require('../../models/members')
const config = require('config')

module.exports = (req, res) => {
  const url = req.body.url || '';
  const id = req.body.id || ''
  const userId = req.user.id;

  const checkParams = (next) => {
    if (!url || !userId) {
      return next({
        code: CONSTANTS.CODE.WRONG_PARAMS
      })
    }

    next();
  }

  const checkMember = (next) => {
    const urlArr = url.split('/');

    if (urlArr.length < 4) {
      return next({
        code: CONSTANTS.CODE.FAIL
      })
    }

    MemberModel
      .findOne({
        _id: userId
      })
      .select('code')
      .lean()
      .exec((err, result) => {
        if (err) {
          return next(err)
        }

        if (!result || !result.code) {
          return next({
            code: CONSTANTS.CODE.FAIL
          })
        }

        if (urlArr[3] !== result.code) {
          return next({
            code: CONSTANTS.CODE.FAIL
          })
        }

        next();
      })

  }

  const decline = (next) => {
    if (id) {
      MediaFile
        .update({
          _id: id,
          url,
          status: 1
        }, {
          updatedAt: Date.now(),
          status: 0
        }, () => { })
    }

    next(null, {
      code: CONSTANTS.CODE.SUCCESS
    });

    if (fs.existsSync(`${ABSPATH}/public${url}`)) {
      fs.unlink(`${ABSPATH}/public${url}`, (err) => { });
    }
  }

  async.waterfall([
    checkParams,
    checkMember,
    decline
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
