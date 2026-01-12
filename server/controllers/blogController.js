import fs from "fs";
import imagekit from "../configs/imageKit.js";
import path from "path"; // Not used here, but kept for completeness
import Blog from "../models/Blog.js";
import { error } from "console";
import Comment from "../models/Comment.js";
import main from "../configs/gemini.js";

export const addBlog = async (req, res) => {
  try {
    const {
      title,
      subTitle,
      description,
      category,
      isPublished = false,
    } = JSON.parse(req.body.blog);
    const imageFile = req.file;

    // Check if all required fields are present
    if (!title || !description || !category || !imageFile) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required fields" });
    }

    const fileBuffer = fs.readFileSync(imageFile.path);

    // Upload image to ImageKit
    const response = await imagekit.upload({
      file: fileBuffer,
      fileName: imageFile.originalname,
      folder: "/blogs",
    });

    // Clean up temp file
    fs.unlinkSync(imageFile.path);

    // Optimize through ImageKit URL transformation (use filePath, not path!)
    const optimizedImageUrl = imagekit.url({
      path: response.filePath, // ← Fixed: Use filePath
      transformation: [
        { quality: "auto" }, // Auto compression
        { format: "webp" }, // Convert to modern format
        { width: 1280 }, // Width resizing (note: string "1280" → number 1280 for consistency)
      ],
    });

    const image = optimizedImageUrl;

    // Create the blog (image is now a valid URL string)
    await Blog.create({
      title,
      subTitle,
      description,
      category,
      image,
      isPublished,
    });

    res.status(201).json({ success: true, message: "Blog added successfully" });
  } catch (error) {
    // Sanitize error message for production
    const message =
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : error.message;
    res.status(500).json({ success: false, message });
  }
};

export const getAllBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find({ isPublished: true });
    res.json({
      success: true,
      message: "Request successful fulfiled",
      blogs,
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};

export const getBlogById = async (req, res) => {
  try {
    const { blogId } = req.params;
    const blog = await Blog.findById(blogId);

    if (!blog) {
      return res.json({
        success: false,
        message: "Blog not found",
      });
    }
    res.json({
      success: true,
      blog,
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};

export const deleteBlogById = async (req, res) => {
  try {
    const { id } = req.body;
    const blog = await Blog.findOneAndDelete(id);

    //Delete all Comments associated with the blog

    await Comment.deleteMany({blog:id});

    res.json({
      success: true,
      message: "Blog deleted successfully",
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};

export const togglePublish = async (req, res) => {
  try {
    const { id } = req.body;
    const blog = await Blog.findById(id);
    blog.isPublished = !blog.isPublished;
    await blog.save();
    res.json({
      success: true,
      message: "Blog status updated",
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};

export const addComment = async (req, res) => {
  try {
    const { blogId, name, content } = req.body;  // Changed 'blog' to 'blogId'
    await Comment.create({ blog: blogId, name, content });
    res.json({
      success: true,
      message: "Comment added successfully",  // Fixed error message
    });
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }
};


// export const getBlogComments = async(req,res)=>{
//   try{
//     const {blogId} = req.body;  // Change from req.body to req.query
//     const Comments = await Comment.find({
//       blog:blogId,
//       isApproved:true
//     }).sort({createdAt:-1});
//     res.json({success:true,Comments})

//   }catch(error){
//    res.json({
//       success: false,
//       message: error.message,
//     });
//   }
// }


export const  getBlogComments = async (req, res) => {
  try {
    const { blogId } =req.params;
  
     const Comments = await Comment.find({
      blog:blogId,
     isApproved:true    // ||false
    }).sort({createdAt:-1});
    res.json({success:true,Comments})

  }catch(error){
   res.json({
      success: false,
      message: error.message,
    });
  }
}


export const generateContent = async(req,res)=>{
  try{
      const{prompt} = req.body;
    const content = await main(prompt +'Generate a detailed blog content for this topic in simple text format stylish ')
    res.json({
      success:true,
      content
    })
  } catch (error) {
    res.json({
      success: false,
      message: error.message,
    });
  }

}