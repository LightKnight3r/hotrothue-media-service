const _ = require('lodash')
const CONSTANTS = require('../const');
const MESSAGES = require('../message');
const async = require('async');
const fs = require('fs');
const pathjs = require('path');
const ABSPATH = pathjs.dirname(process.mainModule.filename);
const moment = require('moment');
module.exports = (req, res, checkDone) => {
  const prefixName = moment(Date.now()).format('YYYY-MM-DD')
  const {
    filename = prefixName,
    originalname = '.jpg',
    mimetype,
    path
  } = req.file
  const {
    name = filename,
    folder,
    format = pathjs.extname(originalname)
  } = req.body

  const filePath = `/uploads/${folder}/${prefixName}-${name}${format}`
  const isImage = mimetype.indexOf('image/') > -1

  const checkParams = (next) => {
    if (!req.file || !folder || !isImage) {
      return next({
        code: CONSTANTS.CODE.WRONG_PARAMS
      })
    }
    next();
  }

  const checkFileExists = (next) => {
    if (fs.existsSync(`${ABSPATH}/public${filePath}`)) {
      fs.unlink(req.file.path, (err) => { });
      return next({
        code: CONSTANTS.CODE.FAIL,
        message: "This file name was used, please change the file name"
      })
    }
    next();
  }

  const checkFolderExists = (next) => {
    if (!fs.existsSync(`${ABSPATH}/public/uploads/${folder}`)) {
      fs.mkdirSync(`${ABSPATH}/public/uploads/${folder}`);
    }
    next();
  }

  async.waterfall([
    checkParams,
    checkFileExists,
    checkFolderExists,
  ], (err, data) => {
    err && _.isError(err) && (data = {
      code: CONSTANTS.CODE.SYSTEM_ERROR,
      message: MESSAGES.SYSTEM.ERROR,
      error: err
    });
    checkDone()
  })
}
