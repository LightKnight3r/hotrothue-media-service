const _ = require('lodash');
const async = require('async');
const CONSTANTS = require('../../const');
const MESSAGES = require('../../message');
const fs = require('fs');
const path = require('path');
const ABSPATH = path.dirname(process.mainModule.filename);

const MediaFile = require('../../models/mediafile');
const MemberModel = require('../../models/members');
const SystemLogModel = require('../../models/systemLog');
const config = require('config');

module.exports = (req, res) => {
  const id = req.body.id || '';
  let ids = [];
  let updatedData = {}, data = {};
  const checkParams = (next) => {
    ids = _.isArray(id) ? id : [id];
    if (!id || !ids.length) {
      return next({
        code: CONSTANTS.CODE.WRONG_PARAMS,
      });
    }

    next();
  };

  const decline = (next) => {
    async.parallelLimit(
      ids.map((id) => (done) => {
        MediaFile.findOneAndUpdate(
          {
            _id: id,
            status: 1,
          },
          {
            updatedAt: Date.now(),
            status: 0,
          },
          {
            new: true,
          }
        )
          .lean()
          .exec((err, result) => {
            if (err) {
              return done(err);
            }

            if (!result) {
              return done({
                code: CONSTANTS.CODE.FAIL,
              });
            }
            data[id] = {
              _id: id,
              status: 1,
            };
            updatedData[id] = result;
            done();
            if (fs.existsSync(`${ABSPATH}/public${result.url}`)) {
              fs.unlink(`${ABSPATH}/public${result.url}`, (err) => {});
            }
          });
      }),
      10,
      (err, results) => {
        next(err);
      }
    );
  };

  const writeLog = (next) => {
    next(null, {
      code: CONSTANTS.CODE.SUCCESS
    });

    SystemLogModel.create(
      {
        user: _.get(req, 'user.id', ''),
        action: 'delete-file',
        description: 'Xóa tệp',
        data: { ids },
        updatedData: { ids },
      },
      () => {}
    );
  };

  async.waterfall([checkParams, decline, writeLog], (err, data) => {
    if (_.isError(err)) {
      logger.logError([err], req.originalUrl, req.body);
    }

    err &&
      _.isError(err) &&
      (data = {
        code: CONSTANTS.CODE.SYSTEM_ERROR,
        message: MESSAGES.SYSTEM.ERROR,
        error: err,
      });

    if (err || data) {
      return res.json(err || data);
    }
  });
};
