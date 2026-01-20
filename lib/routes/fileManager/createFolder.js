const _ = require('lodash');
const async = require('async');
const CONSTANTS = require('../../const')
const MESSAGES = require('../../message');

const MediaFolder = require('../../models/mediafolder')
const tool = require('../../utils/tool');

module.exports = (req, res) => {
  const name = _.get(req, 'body.name', '');
  const uploader = _.get(req, 'body.uploader', '');

  const checkParams = (next) => {
    if (!name) {
      return next({
        code: CONSTANTS.CODE.WRONG_PARAMS
      });
    }

    next();
  }

  const checkFolderExists = (next) => {
    MediaFolder
      .findOne({
        name
      })
      .lean()
      .exec((err, result) => {
        if (err) {
          return next(err)
        }

        if (result) {
          return next({
            code: CONSTANTS.CODE.FAIL,
            message: "Folder name already exists"
          })
        }

        next();
      })
  }

  const createFolder = (next) => {
    let objCreate = {
      name: name.trim(),
      nameAlias: tool.change_alias(name.trim()),
    }

    if (uploader) {
      objCreate.uploader = uploader
    }

    MediaFolder
      .create(objCreate, () => {
        next(null, {
          code: CONSTANTS.CODE.SUCCESS
        });
      })
  }

  async.waterfall([
    checkParams,
    checkFolderExists,
    createFolder
  ], (err, data) => {
    console.log(err, data);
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
