const _ = require('lodash');
const async = require('async');
const CONSTANTS = require('../../const')
const MESSAGES = require('../../message');
const fs = require('fs');
const path = require('path');
const ABSPATH = path.dirname(process.mainModule.filename);
const config = require('config')
var ffmpeg = require('fluent-ffmpeg');

module.exports = (req, res) => {

  let filePath

  const checkParams = (next) => {
    if (!req.file) {
      return next({
        code: CONSTANTS.CODE.WRONG_PARAMS
      })
    }

    next();
  }

  const uploadFile = (next) => {
    const path = `${ABSPATH}/public/uploads/${req.file.filename}.mp4`;

    fs.rename(req.file.path, path, function (err) {
      if (err) {
        return next({
          code: CONSTANTS.CODE.FAIL,
          message: 'File uploaded not successfully',
        })
      }

      filePath = path

      next();
    });
  }

  const compressFile = (next) => {
    // ffmpeg(filePath)
    // .output(`${ABSPATH}/public/uploads/videos/${req.file.filename}.mp4`)
    // .videoCodec('libx264') // Use the H.264 codec for the output video
    // .size('640x480') // Resize the output video
    // .audioBitrate('128k') // Set the audio bitrate
    // .videoBitrate('1024k') // Set the video bitrate
    // .format('mp4') // Set the output format to MP4
    // .on('end', () => {
    //   if (fs.existsSync(filePath)){
    //     fs.unlink(filePath, (err) => {});
    //   }
    //   filePath = `${ABSPATH}/public/uploads/videos/${req.file.filename}.mp4`
    //   next(null,{
    //     code: CONSTANTS.CODE.SUCCESS,
    //     message: 'File uploaded successfully',
    //     filename: `/uploads/videos/${req.file.filename}.mp4`
    //   });
    // })
    // .on('error', (err) => {
    //   console.log('An error occurred: ' + err.message);
    //   return next({
    //     code: CONSTANTS.CODE.FAIL,
    //     message: 'File uploaded not successfully',
    //   })
    // })
    // .run();

    ffmpeg(filePath).audioBitrate(100)
      .size('400x600')
      .on('error', function (err) {
        console.log('An error occurred: ' + err.message);
        return next({
          code: CONSTANTS.CODE.FAIL,
          message: 'File uploaded not successfully',
        })
      })
      .on('end', function () {
        if (fs.existsSync(filePath)) {
          fs.unlink(filePath, (err) => { });
        }

        filePath = `${ABSPATH}/public/uploads/videos/${req.file.filename}.mp4`

        next(null, {
          code: CONSTANTS.CODE.SUCCESS,
          message: 'File uploaded successfully',
          filename: `/uploads/videos/${req.file.filename}.mp4`
        });
      })
      .save(`${ABSPATH}/public/uploads/videos/${req.file.filename}.mp4`);
  }


  async.waterfall([
    checkParams,
    uploadFile,
    compressFile,
  ], (err, data) => {
    err && _.isError(err) && (data = {
      code: CONSTANTS.CODE.SYSTEM_ERROR,
      message: MESSAGES.SYSTEM.ERROR
    });

    res.json(data || err);
  })
}