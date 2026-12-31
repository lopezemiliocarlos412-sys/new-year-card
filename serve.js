'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname);
const port = Number(process.env.PORT) || 8000;
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

function sendFile(request, response, filePath, stats) {
  const contentType = contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  const rangeHeader = request.headers.range;

  response.setHeader('Content-Type', contentType);
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (contentType === 'video/mp4') response.setHeader('Accept-Ranges', 'bytes');

  if (rangeHeader && contentType === 'video/mp4') {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (!match) {
      response.writeHead(416, { 'Content-Range': 'bytes */' + stats.size });
      response.end();
      return;
    }

    const requestedStart = match[1] ? Number(match[1]) : null;
    const requestedEnd = match[2] ? Number(match[2]) : null;
    const start = requestedStart === null ? Math.max(0, stats.size - requestedEnd) : requestedStart;
    const end = requestedEnd === null || requestedStart === null
      ? stats.size - 1
      : Math.min(requestedEnd, stats.size - 1);

    if (start >= stats.size || start < 0 || end < start) {
      response.writeHead(416, { 'Content-Range': 'bytes */' + stats.size });
      response.end();
      return;
    }

    response.writeHead(206, {
      'Content-Length': end - start + 1,
      'Content-Range': 'bytes ' + start + '-' + end + '/' + stats.size
    });
    if (request.method === 'HEAD') response.end();
    else fs.createReadStream(filePath, { start: start, end: end }).pipe(response);
    return;
  }

  response.writeHead(200, { 'Content-Length': stats.size });
  if (request.method === 'HEAD') response.end();
  else fs.createReadStream(filePath).pipe(response);
}

const server = http.createServer(function (request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch (error) {
    response.writeHead(400);
    response.end('Bad request');
    return;
  }

  if (pathname === '/') pathname = '/index.html';
  const filePath = path.resolve(root, '.' + pathname);
  const relativePath = path.relative(root, filePath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  fs.stat(filePath, function (statError, stats) {
    if (statError || !stats.isFile()) {
      response.writeHead(404);
      response.end('Not found');
      return;
    }
    sendFile(request, response, filePath, stats);
  });
});

server.on('error', function (error) {
  if (error.code === 'EADDRINUSE') {
    console.error('Port ' + port + ' is already in use. Stop the other server or run with PORT=8001.');
  } else {
    console.error(error.message);
  }
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', function () {
  console.log('New Year card ready at http://localhost:' + port);
});
