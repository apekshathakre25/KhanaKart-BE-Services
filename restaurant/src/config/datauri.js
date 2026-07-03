const DataUriParser = require("datauri/parser");
const path = require("path");

const getBuffer = (file) => {
  const parser = new DataUriParser();

  const extName = path.extname(file.originalname);

  return parser.format(extName, file.buffer);
};

module.exports = getBuffer;