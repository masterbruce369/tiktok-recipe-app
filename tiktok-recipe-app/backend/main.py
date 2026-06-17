import os
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
# Import the brand-new official Google GenAI SDK
from google import genai
from google.genai import types

from typing import List, Optional

# Import your custom extraction utilities
from extractor import extract_tiktok_metadata, extract_tiktok_audio

# Load environment variables from Windows
load_dotenv()

app = FastAPI(
    title="Tiktok Recipe Extractor API",
    description="Backend engine for stripping TikTok data and converting to structured recipes.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize the official Gemini Client
# It automatically searches for and attaches the 'GEMINI_API_KEY' system variable
try:
    ai_client = genai.Client()
except Exception as e:
    print(f"⚠️ Gemini Initialization Warning: Could not find API key. {e}")
    ai_client = None

class ExtractRequest(BaseModel):
    tiktok_url: str

# Define a strict response structure for our Gatekeeper
class GatewayDecision(BaseModel):
    has_complete_recipe: bool = Field(
        description="Set to True ONLY if the text explicitly contains BOTH a clear list of ingredients/measurements AND the cooking instructions/steps. Set to False otherwise."
    )
    reasoning: str = Field(
        description="If has_complete_recipe is False, list ONLY the missing data components comma-separated (e.g., 'Missing ingredients, missing steps' or 'Missing quantities'). If True, simply state 'None'."
    )

# 2. Individual Ingredient Object Structure (Used inside RecipeSchema)
class IngredientItem(BaseModel):
    name: str = Field(description="The name of the ingredient (e.g., 'smoked Gouda cheese', 'russet potatoes')")
    quantity: str = Field(description="The measurement or amount required (e.g., '1/3 cup', '6 pieces', 'to taste')")

# 1. 🥑 Create the child Nutrition structure
class NutritionSchema(BaseModel):
    calories: int = Field(description="Total calculated energy estimate per serving in kcal.")
    protein_g: int = Field(description="Total protein mass per serving in grams.")
    carbohydrates_g: int = Field(description="Total carbohydrate mass per serving in grams.")
    fats_g: int = Field(description="Total lipid/fat mass per serving in grams.")
    sodium_mg: int = Field(description="Total sodium concentration per serving in milligrams.")

# 2. 🛠️ Update the parent Recipe blueprint
class RecipeSchema(BaseModel):
    title: str = Field(description="A clean, appetizing title for the recipe.")
    
    # 🕒 Updated to match integers and match your prompt rules
    prep_time_minutes: int = Field(description="Time spent cutting, assembling, or chilling active items in minutes.")
    cook_time_minutes: int = Field(description="Actual thermal heating, boiling, or frying time combined in minutes.")
    
    ingredients: List[IngredientItem] = Field(description="The complete list of required ingredients with their exact quantities.")
    steps: List[str] = Field(description="Sequential, numbered step-by-step instructions.")
    
    # 🔥 THE CRITICAL ADDITION: Force the schema to expect nutrition!
    nutrition: NutritionSchema = Field(description="Estimated macro and micro nutrition metrics calculated PER SERVING.")

RecipeSchema.model_rebuild()

# -------------------------------------------------------------------------
# REAL LIVE GEMINI AI GATEKEEPER
# -------------------------------------------------------------------------

def check_if_text_has_recipe(text_content: str) -> GatewayDecision:
    """
    Scans text metadata to verify if a complete recipe layout exists.
    Returns a GatewayDecision object containing the boolean result and the reasoning string.
    """
    system_prompt = (
        "You are an automated API Gateway firewall for Gruberoo. Your job is to scan raw social media text "
        "and determine if it contains a complete recipe.\n\n"
        "CRITICAL REASONING RULE: Keep the 'reasoning' string extremely brief and blunt. "
        "Do not write full sentences. Simply identify the exact information that is missing from the text "
        "(e.g., 'Missing ingredients', 'Missing steps', 'Missing ingredient quantities'). "
        "If everything is present, set reasoning to 'None'.\n\n"
        "CRITICAL TIME CONFIGURATION: Listen carefully for specific operational durations mentioned verbally "
        "or in the text text reference (e.g., 'Boil for 12-15 min', 'Freeze for 45 minutes', 'Fry for 2-3 minutes'). "
        "You MUST isolate these duration markers, calculate them, and mathematically categorize them into the schema:\n"
        "- prep_time: Sum up active cutting, rolling, mixing, and passive freezing/chilling/resting steps.\n"
        "- cook_time: Sum up direct thermal heat applications like boiling, baking, and frying.\n"
        "- total_time: Provide a reasonable sum of the combined durations. Do not leave these fields as null if times are explicitly stated or heard!"
    )

    response = ai_client.models.generate_content(
        model='gemini-2.5-flash',
        contents=f"Analyze this text content:\n\n{text_content}",
        config=types.GenerateContentConfig(
            system_instruction=system_prompt,
            response_mime_type="application/json",
            response_schema=GatewayDecision,
            temperature=0.0  # Kept at 0.0 for deterministic, stable classification
        ),
    )
    
    # Parse the response directly into our Pydantic schema object
    return GatewayDecision.model_validate_json(response.text)

def parse_text_to_recipe_with_gemini(text_content: str) -> RecipeSchema:
    """
    FAST PATH SYSTEM: Takes raw caption text and structures it into our exact Recipe Schema.
    """
    system_instruction = (
    "You are an elite culinary data engineer for Gruberoo. Your task is to extract food recipe data "
    "from social media captions and format them strictly into the requested JSON schema.\n\n"
    "CRITICAL TIME CONFIGURATION: Creators often bury durations inside the steps rather than writing a total time. "
    "You MUST analyze the instructions block, isolate any stated durations (e.g., 'Boil for 12-15 min', 'Place in freezer for 30-45 minutes', 'Fry for 2-3 minutes'), "
    "and mathematically categorize them:\n"
    "- prep_time_minutes: Sum up cutting, rolling, and freezing/chilling resting steps. Convert to an integer.\n"
    "- cook_time_minutes: Sum up direct thermal heat applications like boiling and frying. Convert to an integer.\n"
    "Do not leave these fields as 0 if times exist in the text!\n\n"
    "CRITICAL NUTRITION CONFIGURATION:\n"
    "You MUST analyze the final aggregated ingredients list and mathematically calculate the estimated macro and micro nutrition metrics PER SERVING.\n"
    "First, deduce a logical default serving size if none is explicitly specified in the caption (e.g., a standard noodle dish typically serves 1-2 people).\n"
    "Then, calculate the following values per single serving based on standard nutritional data profiles:\n"
    "- calories: Total energy estimate in kcal (integer).\n"
    "- protein_g: Total protein mass in grams (integer).\n"
    "- carbohydrates_g: Total carbohydrate mass in grams (integer).\n"
    "- fats_g: Total lipid/fat mass in grams (integer).\n"
    "- sodium_mg: Total sodium concentration in milligrams (integer).\n"
    "You must output these properties inside a dedicated, flat 'nutrition' object block. Do not leave them blank or null."
    )

    response = ai_client.models.generate_content(
        model='gemini-2.5-flash',
        contents=f"Extract the recipe from this text metadata:\n\n{text_content}",
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            response_mime_type="application/json",
            response_schema=RecipeSchema,
            temperature=0.2, # Low temperature ensures high accuracy while allowing slight linguistic cleanup
        ),
    )
    
    # Parse and validate the response against our Pydantic model
    return RecipeSchema.model_validate_json(response.text)

def parse_audio_to_recipe_with_gemini(audio_file_path: str, fallback_text_metadata: str) -> RecipeSchema:
    """
    HEAVY PATH SYSTEM: Uploads the local MP3 file to Gemini, combines it with text metadata clues,
    and returns a structured, complete recipe card.
    """
    if not os.path.exists(audio_file_path):
        raise FileNotFoundError(f"Audio asset missing at path: {audio_file_path}")

    print("📤 Uploading local MP3 chunk to Gemini Media Core Services...")
    
    # Use the official SDK Files manager to safely upload the audio file
    audio_upload = ai_client.files.upload(file=audio_file_path)
    print(f"✅ Audio uploaded successfully. Remote URI reference: {audio_upload.uri}")

    system_instruction = (
    "You are an elite culinary data engineer for Gruberoo. Your task is to extract food recipe data "
    "from social media captions and format them strictly into the requested JSON schema.\n\n"
    "CRITICAL TIME CONFIGURATION: Creators often bury durations inside the steps rather than writing a total time. "
    "You MUST analyze the instructions block, isolate any stated durations (e.g., 'Boil for 12-15 min', 'Place in freezer for 30-45 minutes', 'Fry for 2-3 minutes'), "
    "and mathematically categorize them:\n"
    "- prep_time_minutes: Sum up cutting, rolling, and freezing/chilling resting steps. Convert to an integer.\n"
    "- cook_time_minutes: Sum up direct thermal heat applications like boiling and frying. Convert to an integer.\n"
    "Do not leave these fields as 0 if times exist in the text!\n\n"
    "CRITICAL NUTRITION CONFIGURATION:\n"
    "You MUST analyze the final aggregated ingredients list and mathematically calculate the estimated macro and micro nutrition metrics PER SERVING.\n"
    "First, deduce a logical default serving size if none is explicitly specified in the caption (e.g., a standard noodle dish typically serves 1-2 people).\n"
    "Then, calculate the following values per single serving based on standard nutritional data profiles:\n"
    "- calories: Total energy estimate in kcal (integer).\n"
    "- protein_g: Total protein mass in grams (integer).\n"
    "- carbohydrates_g: Total carbohydrate mass in grams (integer).\n"
    "- fats_g: Total lipid/fat mass in grams (integer).\n"
    "- sodium_mg: Total sodium concentration in milligrams (integer).\n"
    "You must output these properties inside a dedicated, flat 'nutrition' object block. Do not leave them blank or null."
    )

    prompt = (
        f"Analyze the attached audio stream to construct the recipe card. "
        f"For supplementary spelling verification, here is the text caption associated with the video:\n\n"
        f"{fallback_text_metadata}"
    )

    try:
        print("🎙️ Gemini is listening to the audio stream and matching schemas...")
        response = ai_client.models.generate_content(
            model='gemini-2.5-flash',
            # Pass BOTH the uploaded audio file object and the text prompt string in the contents array!
            contents=[audio_upload, prompt],
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=RecipeSchema,
                temperature=0.3,
            ),
        )
        
        return RecipeSchema.model_validate_json(response.text)

    finally:
        # CLEANUP: Always delete the temporary file from Google's remote servers once processing is done
        print("🗑️ Scrubbing remote media cloud file reference...")
        ai_client.files.delete(name=audio_upload.name)

# -------------------------------------------------------------------------
# API ENDPOINT
# -------------------------------------------------------------------------

@app.get("/")
def read_root():
    return {"status": "online", "service": "Tiktok Recipe Extractor API"}

@app.post("/api/extract", status_code=status.HTTP_200_OK)
async def extract_recipe(payload: ExtractRequest):
    url = payload.tiktok_url.strip()
    
    if "tiktok.com" not in url.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Invalid TikTok URL. Please provide a valid TikTok sharing link."
        )
    
    combined_text = ""
    local_audio_path = None # Track file location for local cleanup mapping
    
    # --- 1. FAST PATH: Text Metadata Extraction & Parsing ---
    try:
        print(f"⚡ Starting Fast Path check for: {url}")
        metadata = extract_tiktok_metadata(url)
        combined_text = f"Title: {metadata['title']}\nDescription: {metadata['description']}\nTags: {', '.join(metadata['tags'])}"
        
        # 🧠 Get the full decision object from Gemini
        decision = check_if_text_has_recipe(combined_text)
        
        print(f"🧐 Gateway Audit Reason: \"{decision.reasoning}\"") # <-- THIS WILL PRINT THE EXACT REASON
        
        if decision.has_complete_recipe:
            print("🚀 Fast Path Triggered: Gemini verified a complete recipe lives in the description text!")
            structured_recipe = parse_text_to_recipe_with_gemini(combined_text)
            return {
                "success": True,
                "extraction_source": "metadata_description",
                "message": "Recipe successfully parsed entirely from video text description.",
                "data": structured_recipe
            }
        
        print("📝 Proceeding to Heavy Path fallback.")
        
    except Exception as metadata_err:
        print(f"⚠️ Fast Path check skipped/failed: {str(metadata_err)}")

    # --- 2. HEAVY PATH (FALLBACK): Audio Extraction & Multimodal Parsing ---
    try:
        print("🎙️ Heavy Path Triggered: Extracting audio via yt-dlp...")
        local_audio_path = extract_tiktok_audio(url)
        
        print("🧠 Invoking Audio Multimodal Transformer...")
        structured_recipe = parse_audio_to_recipe_with_gemini(local_audio_path, combined_text)
        
        return {
            "success": True,
            "extraction_source": "audio_transcription",
            "message": "TikTok audio stream successfully extracted and structured via Multimodal AI.",
            "data": structured_recipe
        }
        
    except Exception as err:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Extraction pipeline failed completely: {str(err)}"
        )
        
    finally:
        # 🗑️ AUTOMATIC LOCAL MACHINE CLEANUP
        # If a local .mp3 file was successfully created, delete it from your hard drive now!
        if local_audio_path and os.path.exists(local_audio_path):
            try:
                print(f"🧹 Local Housekeeping: Wiping temporary asset at {local_audio_path}")
                os.remove(local_audio_path)
                print("✨ Local tmp_audio folder clean!")
            except Exception as clean_err:
                print(f"⚠️ Could not delete local temp audio file: {clean_err}")