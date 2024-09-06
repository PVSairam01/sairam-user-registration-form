var express = require('express');
var mongoose = require('mongoose');
var app = express();
//const CourseContent = require("./CourseContentSchema");


const mongoUri = 'mongodb://localhost:27017/MentorPoint';
mongoose.connect(mongoUri).then(() => {
  console.log('Connected to MongoDB');
}).catch(err => {
  console.error('MongoDB connection error:', err);
});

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

  const Schema = mongoose.Schema;

  // Sub-section schema
  const SubSectionSchema = new Schema({
      name: { type: String, required: true },
      path: { type: String, required: true }
  });
  
  // Section schema
  const SectionSchema = new Schema({
      section_name: { type: String, required: true },
      section_path: { type: String, required: true },
      expand: { type: Boolean, required: true },
      sub_sections: [SubSectionSchema] // Embedding sub-sections array
  });
  
  // Course schema
  const CourseStructureSchema = new Schema({
      course_name: { type: String, required: true },
      path: { type: String, required: true },
      sections: [SectionSchema] // Embedding sections array
  });
  const CourseStructure = new mongoose.model('course_structure', CourseStructureSchema);

 var CourseContent = new mongoose.model('course_content', CourseContentSchema);

app.get('/tutorial/:path', function (req, res) {
    
    const id = req.params.path;
    console.log("**************************************");
    console.log(id);
    CourseContent.findOne({path:id}).then((data) => {
      if (data) {
        console.log("**************************************");
        console.log(data);
        console.log("**************************************");
        /*res.render(indexHtml, {
          req,
          providers: [
            { provide: DATA, useValue: data }
          ]
        });*/
        res.json(data);
      } else {
        res.status(404).send('Data not found');
      }
    }).catch((err) => {
      res.status(500).send('Server error');
    });
    //console.log(query.getQuery());
});

app.get('/course-structure/:path', function (req, res) {
    
    const id = req.params.path;
    console.log("**************************************");
    console.log(id);
    CourseStructure.findOne({path:id}).then((data) => {
      if (data) {
        console.log("**************************************");
        console.log(data);
        console.log("**************************************");
        /*res.render(indexHtml, {
          req,
          providers: [
            { provide: DATA, useValue: data }
          ]
        });*/
        res.json(data);
      } else {
        res.status(404).send('Data not found');
      }
    }).catch((err) => {
      res.status(500).send('Server error');
    });
    //console.log(query.getQuery());
});


app.listen(3000, function () {
  console.log('Example app listening on port 3000!');
});