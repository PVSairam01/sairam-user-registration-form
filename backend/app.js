var express = require('express');
var mongoose = require('mongoose');
var app = express();
const session = require("express-session");
var cookie_parser = require('cookie-parser');
const cors = require('cors');
const { systemInstruction } = require('./systemInstruction');
//const CourseContent = require("./CourseContentSchema");


const mongoUri = 'mongodb+srv://admin:admin@mentorpoint.qzbdb.mongodb.net/MentorPoint';//'mongodb://localhost:27017/MentorPoint';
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
    course_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourseStructure', // Reference the CourseStructure model
      required: true
    },
    path: {
      type:String,
      require:true 
    },
    content:{
      type:String,
      require:true
    },
    notes:{
      type:String,
      require:false
    },
    detailed_explaination:{
      type:String,
      require:false
    },
    metaTags:{
      type:String,
      require:false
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
      sections: [SectionSchema], // Embedding sections array
      intial_subpath: { type: String, required: true },
      fontawsome_icon: { type: String, required: true }
  });
  const CourseStructure = new mongoose.model('course_structure', CourseStructureSchema);

 var CourseContent = new mongoose.model('course_content', CourseContentSchema);

 app.use(session({
  secret: "surya",
  saveUninitialized: true,
  resave: true
}));
// Enable CORS for all origins
app.use(cors()); 
app.use(cookie_parser())

app.get('/tutorial/:course/:path', async function (req, res) {
    
    const id = req.params.path;
    const course = req.params.course;
    let subSectionName = "";
    
    structure = await CourseStructure.findOne({path:course});
    let courseName = structure['course_name'];
    let courseId = structure['_id'];
    if(structure){
      let sections = structure.sections;
      for(let s of sections){
        let subsec = s.sub_sections;
        if(subsec){
          for(let ss of subsec){
            if(ss['path'] == id){
              subSectionName = ss['name'];
            }
          }
        }
      }
    }
    //console.log("**************************************");
    console.log(id);
    data = await CourseContent.findOne({path:id});
    console.log("data"+data);
        if(!data){
          let jsonString  = await systemInstruction(courseName,subSectionName);
          console.log(JSON.stringify(jsonString));
          jsonString = jsonString.substring(7,jsonString.length-4);
          
          const sanitizedString = jsonString;

          console.log(sanitizedString)
          json = JSON.parse(sanitizedString);
          json['course_id'] = courseId;
          json['path'] = id;
          json['name'] = subSectionName;
          // Insert the generated content into the database
          const newContent = new CourseContent(json);
          data = await newContent.save();
          
        }  
    if (data) {
        res.json(data);
      } else {
        res.status(404).send('Data not found');
      }
    })
    //console.log(query.getQuery());


app.get('/course-structure/:path', function (req, res) {
    
    const id = req.params.path;
    console.log("**************************************");
    console.log(id);
    CourseStructure.findOne({path:id}).then((data) => {
      if (data) {
       // console.log("**************************************");
        console.log(data);
        //console.log("**************************************");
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

app.get('/courses', function (req, res) {
  console.log("**************************************");
  CourseStructure.find().then((data) => {
    if (data) {
      let courses=[];
      //console.log("**************************************");
      //console.log(data);
      for(let d of data){
        let course={
          "course_name":d.course_name,
          "sub_path":d.intial_subpath,
          "path":d.path,
          "fontawsomeIcon":d.fontawsome_icon,
          "link":"/tutorial/"+d.path+"/"+d.intial_subpath
        }
        courses.push(course);
      }
      //console.log("**************************************");
      /*res.render(indexHtml, {
        req,
        providers: [
          { provide: DATA, useValue: data }
        ]
      });*/
      res.json(courses);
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