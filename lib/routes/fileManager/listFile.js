const _ = require('lodash');
const async = require('async');
const CONSTANTS = require('../../const')
const MESSAGES = require('../../message');

const MediaFile = require('../../models/mediafile')
const tool = require('../../utils/tool');

module.exports = (req, res) => {

  const name = _.get(req, 'body.name', '');
  const sort = _.get(req, 'body.sort', -1)
  const folder = _.get(req, 'body.folder', '');
  const limit = _.get(req, 'body.limit', 30);
  const page = _.get(req, 'body.page', 0);

  const checkParams = (next) => {
    next();
  }

  const listFile = (next) => {
    let query = {
      status: 1
    }

    if (name && name.trim()) {
      query.nameAlias = new RegExp(`${tool.change_alias(name.trim())}`)
    }

    if (folder) {
      query.folder = folder
    }

    MediaFile
      .find(query)
      .sort({
        updatedAt: sort
      })
      .skip(page * limit)
      .limit(limit)
      .select('name url type')
      .lean()
      .exec((err, results) => {
        if (err) {
          return next(err)
        }

        next(null, {
          code: CONSTANTS.CODE.SUCCESS,
          data: results
        });
      })
  }

  async.waterfall([
    checkParams,
    listFile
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
