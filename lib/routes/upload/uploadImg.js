const _ = require('lodash');
const async = require('async');
const CONSTANTS = require('../../const')
const MESSAGES = require('../../message');
const fs = require('fs');
const pathjs = require('path');
const ABSPATH = pathjs.dirname(process.mainModule.filename);
const moment = require('moment');

const gm = require('gm');
const sizeOf = require('image-size');

module.exports = async (req, res) => {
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
    format = pathjs.extname(originalname),
    resize = true,
    trim,
    watermark
  } = req.body
  const MAXIMUM_SIZE = 700;

  const filePath = `/uploads/${folder}/${prefixName}-${name}${format}`
  const absFilePath = `${ABSPATH}/public${filePath}`
  const uploadFile = (next) => {
    fs.rename(path, absFilePath, function (err) {
      if (err) {
        fs.unlink(req.file.path, (err) => { });
        return next({
          code: CONSTANTS.CODE.FAIL,
          message: 'File upload not successfully',
        })
      }
      next();
    });
  }

  const resizeImg = (next) => {
    const demensions = sizeOf(absFilePath)
    const width = demensions.width > MAXIMUM_SIZE ? MAXIMUM_SIZE : demensions.width;
    const height = demensions.height > MAXIMUM_SIZE ? MAXIMUM_SIZE : demensions.height;
    gm(absFilePath)
      .resize(width, height)
      .noProfile()
      .write(absFilePath, function (err) {
        if (err) {
          return next({
            code: CONSTANTS.CODE.FAIL,
            message: 'File uploaded successfully, resize fail',
            filename: filePath
          })
        }
        next()
      });
  }

  const trimImg = (next) => {
    gm(absFilePath)
      .command('convert')
      .fuzz(30, true)
      .trim()
      .write(absFilePath, function (err) {
        if (err) {
          return next({
            code: CONSTANTS.CODE.FAIL,
            message: 'File uploaded successfully, trim fail',
            filename: filePath
          })
        }
        next()

      });
  }

  const watermarkImg = (next) => {
    gm(absFilePath)
      .composite(`${ABSPATH}/public/uploads/system-images/watermark.png`)
      .gravity('Center')
      .write(absFilePath, function (err) {
        if (err) {
          return next({
            code: CONSTANTS.CODE.FAIL,
            message: 'File uploaded successfully, watermark fail',
            filename: filePath
          })
        }
        next()
      });
  }

  const functions = [
    uploadFile
  ]

  if (trim) functions.push(trimImg)
  if (resize) functions.push(resizeImg)
  if (watermark) functions.push(watermarkImg)

  async.waterfall(functions, (err, data) => {
    if (_.isError(err)) {
      logger.logError([err], req.originalUrl, req.body);
    }
    err && _.isError(err) && (data = {
      code: CONSTANTS.CODE.SYSTEM_ERROR,
      message: MESSAGES.SYSTEM.ERROR,
      error: err
    });
    return res.json(err || {
      code: CONSTANTS.CODE.SUCCESS,
      message: 'File uploaded successfully',
      filename: filePath
    });
  })
}
