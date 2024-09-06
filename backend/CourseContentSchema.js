var mongoose = require('mongoose');

const CourseContentSchema = new mongoose.Schema({
  name: {
    type:String,
    require:true
  },
  path: {
    type:String,
    require:true 
  },
  content:{
    type:String,
    require:true
  }
  // other fields
});

module.exports = new mongoose.model('course_content', CourseContentSchema);