import { NextResponse } from "next/server";
import { uploadImages } from "../../../../../lib/cloudinary";
import dbConnect from "../../../../../lib/dbConnect";
import User from "../../../../../models/User";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export async function POST(req) {
  await dbConnect();

  try {
    const formData = await req.formData();
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");
    const profilePictureFile = formData.get("profilePicture");

    if (!name || !email || !password) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    if (!PASSWORD_REGEX.test(password)) {
      return NextResponse.json(
        {
          error:
            "Password must be at least 8 characters and include uppercase, lowercase, number, and special character",
        },
        { status: 400 }
      );
    }

    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 400 });
    }

    let profilePictureUrl = "/images/default-avatar.png";
    if (profilePictureFile && typeof profilePictureFile !== "string" && profilePictureFile.size > 0) {
      const urls = await uploadImages(profilePictureFile);
      if (urls[0]) profilePictureUrl = urls[0];
    }

    const newUser = await User.create({
      name,
      email,
      password,
      profilePicture: profilePictureUrl,
    });

    const safeUser = {
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      profilePicture: newUser.profilePicture,
      isAdmin: newUser.isAdmin,
      status: newUser.status,
      createdAt: newUser.createdAt,
    };

    return NextResponse.json(safeUser, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Registration failed" }, { status: 500 });
  }
}