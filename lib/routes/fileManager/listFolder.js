const _ = require('lodash');
const async = require('async');
const CONSTANTS = require('../../const')
const MESSAGES = require('../../message');

const MediaFolder = require('../../models/mediafolder')
const tool = require('../../utils/tool');

module.exports = (req, res) => {

  const name = _.get(req, 'body.name', '');
  const sort = _.get(req, 'body.sort', -1)

  const checkParams = (next) => {
    next();
  }

  const listFolder = (next) => {
    let query = {

    }

    if (name && name.trim()) {
      query.nameAlias = new RegExp(`${tool.change_alias(name.trim())}`)
    }

    MediaFolder
      .find(query)
      .sort({
        createdAt: sort
      })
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
    listFolder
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
