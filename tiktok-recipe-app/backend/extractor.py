import os
import yt_dlp
import time

# Define where we want to temporarily dump the downloaded audio files
DOWNLOAD_DIR = os.path.join(os.path.dirname(__file__), "tmp_audio")

# Ensure the folder exists on your disk
os.makedirs(DOWNLOAD_DIR, exist_ok=True)

def extract_tiktok_audio(tiktok_url: str) -> str:
    """
    Takes a TikTok URL, extracts the audio stream, converts it to a lightweight MP3,
    and returns the absolute local file path to that audio file.
    """
    # Run a quick sweep to clear previous outdated audio traces before generating a new one
    cleanup_old_audio_files(max_age_seconds=300)
    
    # Unique output filename template based on the video's ID string
    # This prevents files from overwriting each other
    output_template = os.path.join(DOWNLOAD_DIR, "%(id)s.%(ext)s")
    
    # Highly optimized configurations for fast extraction
    ydl_opts = {
        'format': 'bestaudio/best',  # Only stream out audio tracks
        'outtmpl': output_template,
        'quiet': True,
        'no_warnings': True,

        # WINDOWS FILE-LOCK FIXES
        'windowsfilenames': True,    # Forces strict Windows-compatible naming rules
        'cachedir': False,           # Disables local yt-dlp caching to stop background lock files
        
        # SPEED OPTIMIZATIONS
        'extract_flat': False,       # Forces resolution of short links immediately
        'skip_download': False,      # Ensures files land on disk
        'check_formats': False,      # Skip probing formats we won't use anyway
        'socket_timeout': 10,        # Don't let a hanging connection freeze your FastAPI server
        
        # Postprocessor to force MP3 mapping via FFmpeg
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '128',
        }],
        
        # CLOAKING BEST PRACTICE: Prevent TikTok from instantly throttling your IP address
        'http_headers': {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Sec-Fetch-Mode': 'navigate',
        }
    }
    
    try:
        print(f"🔄 Spawning extraction worker for: {tiktok_url}")
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            # Extract video data and trigger download
            info_dict = ydl.extract_info(tiktok_url, download=True)
            
            # Retrieve the video ID to pinpoint our newly created file
            video_id = info_dict.get("id", None)
            if not video_id:
                raise Exception("Could not extract a valid ID from the TikTok link.")
            
            # Construct the exact expected final path of our file
            expected_mp3_path = os.path.join(DOWNLOAD_DIR, f"{video_id}.mp3")
            
            if os.path.exists(expected_mp3_path):
                print(f"✅ Extraction complete! Audio saved at: {expected_mp3_path}")
                return expected_mp3_path
            else:
                raise FileNotFoundError("FFmpeg conversion completed but file was not found.")
                
    except Exception as e:
        print(f"❌ yt-dlp Core Error: {str(e)}")
        raise Exception(f"Failed to extract media from link: {str(e)}")

def extract_tiktok_metadata(tiktok_url: str) -> dict:
    """
    FAST PATH: Instantly pulls the text descriptions and tags without downloading the media.
    """
    ydl_opts = {
        'extract_flat': False,
        'skip_download': True,  # CRITICAL: Tells yt-dlp NOT to download files!
        'quiet': True,
        'no_warnings': True,
        'http_headers': {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        }
    }
    
    try:
        print(f"🔍 Fetching video text metadata for: {tiktok_url}")
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info_dict = ydl.extract_info(tiktok_url, download=False)
            return {
                "title": info_dict.get("title", ""),
                "description": info_dict.get("description", ""),
                "tags": info_dict.get("tags", [])
            }
    except Exception as e:
        print(f"❌ Metadata extraction failed: {str(e)}")
        raise Exception(f"Failed to fetch metadata: {str(e)}")

def cleanup_old_audio_files(max_age_seconds: int = 300):
    """
    Scans the tmp_audio folder and deletes any file older than max_age_seconds (default 5 mins).
    This keeps our server disk footprint completely clean.
    """
    try:
        now = time.time()
        for filename in os.listdir(DOWNLOAD_DIR):
            file_path = os.path.join(DOWNLOAD_DIR, filename)
            
            # Make sure it's an actual file and verify its age
            if os.path.isfile(file_path):
                file_modified_time = os.path.getmtime(file_path)
                if (now - file_modified_time) > max_age_seconds:
                    os.remove(file_path)
                    print(f"🧹 Housekeeping: Removed temporary cached file: {filename}")
    except Exception as e:
        print(f"⚠️ Housekeeping warning: Failed to run automatic cleanup: {str(e)}")


