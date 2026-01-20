const _ = require('lodash');
const async = require('async');
const CONSTANTS = require('../../const')
const MESSAGES = require('../../message');
const fs = require('fs');
const path = require('path');
const ABSPATH = path.dirname(process.mainModule.filename);
const moment = require('moment');

const gm = require('gm').subClass({ imageMagick: true });
const MediaFolder = require('../../models/mediafolder')
const MediaFile = require('../../models/mediafile')
const MemberModel = require('../../models/members')
const tool = require('../../utils/tool');
const config = require('config');
const convert = require('heic-convert');
const { promisify } = require('util');

module.exports = (req, res) => {

  const prefixName = moment(Date.now()).format('YYYY-MM-DD')

  let fileName = req.file ? req.file.filename : ''
  if (req.body.name) {
    fileName = req.body.name
  }
  let width, height

  const folder = `${req.body.folder}` || ''
  const noReduce = req.body.noReduce || 0
  let isImage;
  const MAXIMUM_SIZE = 700;

  const uploader = _.get(req, 'body.uploader', '');
  let folderId;
  let isHEIC = false

  const userId = _.get(req, 'user.id', '');
  let memberCode;

  const checkParams = (next) => {
    if (!req.file || !req.body.folder) {
      return next({
        code: CONSTANTS.CODE.WRONG_PARAMS
      })
    }

    isImage = req.file.mimetype.indexOf('image/') > -1
    isHEIC = req.file.mimetype.indexOf('HEIC') > -1 || req.file.mimetype.indexOf('heic') > -1

    next();
  }

  const findMember = (next) => {
    if (!userId) {
      return next();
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

        if (result && result.code) {
          memberCode = result.code
        }

        next();
      })
  }

  const checkFileExists = (next) => {
    let filePath = `${ABSPATH}/public/uploads/${folder}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`;
    if (memberCode) {
      filePath = `${ABSPATH}/public/uploads/${folder}/${memberCode}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`;
    }

    if (fs.existsSync(filePath)) {
      fs.unlink(req.file.path, (err) => { });
      return next({
        code: CONSTANTS.CODE.FAIL,
        message: "This file name was used, please change the file name"
      })
    }

    next();
  }

  const checkFolderCreated = (next) => {
    MediaFolder
      .findOne({
        name: folder
      })
      .lean()
      .exec((err, result) => {
        if (err) {
          return next(err)
        }

        if (!result) {
          return next({
            code: CONSTANTS.CODE.FAIL,
            message: "You do not have permission to upload to this location"
          })
        }

        folderId = result._id

        next();
      })
  }

  const createFolder = (next) => {
    if (folderId) {
      return next();
    }

    let objCreate = {
      name: folder,
      nameAlias: tool.change_alias(folder),
    }

    if (uploader) {
      objCreate.uploader = uploader
    }

    MediaFolder
      .create(objCreate, () => {
        next();
      })
  }

  const checkFolderExists = (next) => {
    if (!fs.existsSync(`${ABSPATH}/public/uploads/${folder}`)) {
      fs.mkdirSync(`${ABSPATH}/public/uploads/${folder}`);
    }

    if (memberCode && !fs.existsSync(`${ABSPATH}/public/uploads/${folder}/${memberCode}`)) {
      fs.mkdirSync(`${ABSPATH}/public/uploads/${folder}/${memberCode}`);
    }

    next();
  }

  const convertHEIC = (next) => {
    if (!isHEIC) {
      return next();
    }

    let filePath = `${ABSPATH}/public/uploads/${folder}/${prefixName}-${fileName}.png`;
    if (memberCode) {
      filePath = `${ABSPATH}/public/uploads/${folder}/${memberCode}/${prefixName}-${fileName}.png`;
    }

    if (fs.existsSync(filePath)) {
      return next({
        code: CONSTANTS.CODE.FAIL,
        message: "This file name was used, please change the file name"
      })
    }

    (async () => {
      const inputBuffer = await promisify(fs.readFile)(req.file.path);
      const outputBuffer = await convert({
        buffer: inputBuffer,
        format: 'PNG',
        quality: 1
      });

      await promisify(fs.writeFile)(`${ABSPATH}/public/uploads/${fileName}.png`, outputBuffer);
      req.file.originalname = `${fileName}.png`;
      req.file.mimetype = 'image/png';
      req.file.path = `${ABSPATH}/public/uploads/${fileName}.png`

      next();
    })();
  }

  const getSize = (next) => {
    if (!isImage) {
      return next();
    }

    gm(req.file.path)
      .size(function (err, size) {
        if (!err) {
          width = size.width;
          height = size.height;

          return next();
        }

        next({
          code: CONSTANTS.CODE.FAIL,
          message: "Cannot get width height"
        })
      });
  }

  const checkReduce = (next) => {

    if (!isImage || noReduce) {
      return next();
    }

    let standardWidth = width;
    let standardHeight = height;
    let filePath = `${ABSPATH}/public/uploads/${folder}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`;
    if (memberCode) {
      filePath = `${ABSPATH}/public/uploads/${folder}/${memberCode}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`;
    }

    if (width > height) {
      if (width > MAXIMUM_SIZE) {
        standardWidth = MAXIMUM_SIZE;
        standardHeight = parseInt(MAXIMUM_SIZE * height / width)
      }
    } else {
      if (height > MAXIMUM_SIZE) {
        standardHeight = MAXIMUM_SIZE;
        standardWidth = parseInt(MAXIMUM_SIZE * width / height)
      }
    }

    if (standardWidth === width && standardHeight === height) {
      return next();
    }

    gm(req.file.path)
      .resize(standardWidth, standardHeight)
      .noProfile()
      .write(filePath, function (err) {
        if (err) {
          return next({
            code: CONSTANTS.CODE.FAIL,
            message: 'File uploaded not successfully',
          })
        }
        const stats = fs.statSync(filePath)
        const fileSizeInBytes = stats.size;
        let url = `/uploads/${folder}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`
        if (memberCode) {
          url = `/uploads/${folder}/${memberCode}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`
        }

        let objCreate = {
          name: fileName,
          nameAlias: tool.change_alias(fileName),
          folder: folderId,
          type: req.file.mimetype,
          size: fileSizeInBytes,
          width: standardWidth,
          height: standardHeight,
          url
        }

        if (uploader) {
          objCreate.uploader = uploader
        }

        MediaFile
          .create(objCreate, (err, result) => {
            if (err) {
              return next(err)
            }

            return next({
              code: CONSTANTS.CODE.SUCCESS,
              message: 'File uploaded successfully',
              file: result,
              filename: url
            });
          })
      });
  }

  const uploadFile = (next) => {
    let filePath = `${ABSPATH}/public/uploads/${folder}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`;
    let url = `/uploads/${folder}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`;

    if (memberCode) {
      filePath = `${ABSPATH}/public/uploads/${folder}/${memberCode}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`;
      url = `/uploads/${folder}/${memberCode}/${prefixName}-${fileName}${path.extname(req.file.originalname)}`;
    }

    fs.rename(req.file.path, filePath, function (err) {
      if (err) {

        return next({
          code: CONSTANTS.CODE.FAIL,
          message: 'File uploaded not successfully',
        })
      }

      let objCreate = {
        name: fileName,
        nameAlias: tool.change_alias(fileName),
        folder: folderId,
        type: req.file.mimetype,
        size: req.file.size,
        width,
        height,
        url
      }

      if (uploader) {
        objCreate.uploader = uploader
      }

      MediaFile
        .create(objCreate, (err, result) => {
          if (err) {
            return next(err)
          }

          next(null, {
            code: CONSTANTS.CODE.SUCCESS,
            message: 'File uploaded successfully',
            file: result,
            filename: url
          });
        })
    });
  }
  async.waterfall([
    checkParams,
    findMember,
    checkFileExists,
    checkFolderCreated,
    createFolder,
    checkFolderExists,
    convertHEIC,
    getSize,
    checkReduce,
    uploadFile
  ], (err, data) => {
    if (_.isError(err)) {
      logger.logError([err], req.originalUrl, req.body);
    }

    err && _.isError(err) && (data = {
      code: CONSTANTS.CODE.SYSTEM_ERROR,
      message: MESSAGES.SYSTEM.ERROR,
      error: err
    });

    if (req.file && req.file.path) {
      fs.unlink(req.file.path, (err) => { });
    }

    if (err || data) {
      return res.json(err || data);
    }
  })
}
