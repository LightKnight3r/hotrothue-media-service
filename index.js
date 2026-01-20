const config = require('config')
const cors = require('cors')
const express = require('express')
const Logger = require('./lib/logger')

// Global variables
global.logger = Logger(`${__dirname}/logs`);
global.fs = require('fs');
global._ = require('lodash')

const multer = require('multer');
const upload = multer({
  dest: 'public/uploads'
});

// Middleware
const bodyParser = require('body-parser')
const checkerMiddleware = require('./lib/middleware/checker');
const tokenToUserMiddleware = require('./lib/middleware/tokenToUser');
const verifyPermission = require('./lib/middleware/verifyPermission');

// Handle routes
const UploadHandle = require('./lib/routes/upload');
const FileManagerHandle = require('./lib/routes/fileManager');

// Start server, socket
const app = express();
const server = require('http').Server(app);

app.use(express.static('public'))
app.use(bodyParser.json());
const corsOpts = {
  origin: '*',

  methods: [
    'GET',
    'POST',
  ],

  allowedHeaders: [
    'Content-Type',
  ],
};
app.use(cors(corsOpts))

app.post('/api/v1.0/upload-single', upload.single('fileUpload'), tokenToUserMiddleware, UploadHandle.uploadSingleFile);
app.post('/api/v1.0/upload-file-contract', upload.single('fileUpload'), UploadHandle.uploadSingleFile);
app.post('/api/v1.0/decline-file', tokenToUserMiddleware, UploadHandle.declineFile);
app.post('/api/v1.0/upload-video', upload.single('fileUpload'), UploadHandle.uploadVideo);
app.post('/api/v1.0/upload-image', upload.single('fileUpload'), checkerMiddleware, UploadHandle.uploadImg);

app.post('/api/v1.0/file-manager/create-folder', tokenToUserMiddleware, verifyPermission('file-manager'), FileManagerHandle.createFolder)
app.post('/api/v1.0/file-manager/list-folder', tokenToUserMiddleware, verifyPermission('file-manager'), FileManagerHandle.listFolder)
app.post('/api/v1.0/file-manager/list-file', tokenToUserMiddleware, verifyPermission('file-manager'), FileManagerHandle.listFile)
app.post('/api/v1.0/file-manager/get-file', FileManagerHandle.getFile)
app.post('/api/v1.0/file-manager/delete-file', tokenToUserMiddleware, verifyPermission('delete-file'), FileManagerHandle.deleteFile)

const port = _.get(config, 'port', 3000);
server.listen(port, () => {
  logger.logInfo('Server listening at port:', port)
  logger.logError(['Server restart at port:', port])
});

process.on('uncaughtException', (err) => {
  logger.logError(['uncaughtException', err])
});
