import { NextRequest, NextResponse } from "next/server";
import { extractText } from "unpdf";
import { requireApiUser } from "@/lib/apiAuth";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) {
      return auth.response;
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "File must be a PDF" },
        { status: 400 }
      );
    }

    // Convert File to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Extract text using unpdf
    const result = await extractText(arrayBuffer);
    
    // Handle different return formats from unpdf
    let text: string;
    if (typeof result.text === 'string') {
      text = result.text;
    } else if (Array.isArray(result.text)) {
      // If it's an array of pages, join them
      text = result.text.join('\n\n');
    } else {
      text = String(result.text || '');
    }
    
    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "Could not extract text from PDF. The PDF may be scanned or image-based." },
        { status: 422 }
      );
    }

    // Clean up the text
    const cleanedText = text
      // Normalize whitespace within lines
      .replace(/[ \t]+/g, " ")
      // Remove excessive line breaks
      .replace(/\n{3,}/g, "\n\n")
      // Trim
      .trim();

    return NextResponse.json({
      text: cleanedText,
      pages: result.totalPages,
    });
  } catch (error) {
    console.error("PDF parsing error:", error);
    return NextResponse.json(
      { error: "Failed to parse PDF. The file may be corrupted or password-protected." },
      { status: 500 }
    );
  }
}
