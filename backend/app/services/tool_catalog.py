from __future__ import annotations
import re
from app.core.exceptions import NotFoundError
from app.schemas.tools import (
    CategoryDefinition,
    PrivacyMode,
    ProcessingMode,
    SearchMatch,
    ToolAvailability,
    ToolDefinition,
)
from app.services.catalog_extensions import EXTENDED_TOOLS

_TOKEN_RE = re.compile(r"[a-z0-9]+")


def _tokenize(text: str) -> set[str]:
    return set(_TOKEN_RE.findall(text.lower()))


_CATEGORIES_RAW: list[CategoryDefinition] = [
    CategoryDefinition(
        id="pdf-documents",
        name="PDF & Documents",
        slug="pdf-documents",
        description="Merge, split, compress, rotate, extract pages, and inspect documents.",
        sort_order=1,
    ),
    CategoryDefinition(
        id="image-studio",
        name="Image Studio",
        slug="image-studio",
        description="Resize, compress, crop, convert formats, inspect metadata, and encode images.",
        sort_order=2,
    ),
    CategoryDefinition(
        id="video-audio",
        name="Video & Audio",
        slug="video-audio",
        description="Media compression, trimming, format conversion, and audio utilities.",
        sort_order=3,
    ),
    CategoryDefinition(
        id="developer-tools",
        name="Developer Tools",
        slug="developer-tools",
        description="JSON, Base64, UUID, JWT, regex, Markdown, and encoding utilities.",
        sort_order=4,
    ),
    CategoryDefinition(
        id="text-writing",
        name="Text & Writing",
        slug="text-writing",
        description="Word count, character count, case conversion, text diff, and cleanup.",
        sort_order=5,
    ),
    CategoryDefinition(
        id="calculators-converters",
        name="Calculators & Converters",
        slug="calculators-converters",
        description="Percentage, EMI, GST, age, compound interest, and unit conversions.",
        sort_order=6,
    ),
    CategoryDefinition(
        id="ai-studio",
        name="AI Studio",
        slug="ai-studio",
        description="Optional AI-assisted summarization, translation, rewriting, and explanation.",
        sort_order=7,
    ),
    CategoryDefinition(
        id="security-privacy",
        name="Security & Privacy",
        slug="security-privacy",
        description="Password generation, hashing, checksums, and safe archive inspection.",
        sort_order=8,
    ),
    CategoryDefinition(
        id="qr-barcode",
        name="QR & Barcode",
        slug="qr-barcode",
        description="Generate and read QR codes for URLs, Wi-Fi, contacts, and text.",
        sort_order=9,
    ),
    CategoryDefinition(
        id="design-color",
        name="Design & Color",
        slug="design-color",
        description="Color palettes, HEX/RGB conversion, contrast checks, and CSS utilities.",
        sort_order=10,
    ),
    CategoryDefinition(
        id="productivity",
        name="Productivity",
        slug="productivity",
        description="Timers, notes, date calculations, and lightweight focus utilities.",
        sort_order=11,
    ),
    CategoryDefinition(
        id="social-marketing",
        name="Social & Marketing",
        slug="social-marketing",
        description="UTM builders, Open Graph previews, and social image sizing.",
        sort_order=12,
    ),
]


_TOOLS_RAW: list[ToolDefinition] = [
    ToolDefinition(
        id="pdf-merger",
        name="PDF Merger",
        description="Combine multiple PDF files into a single ordered PDF document.",
        category="pdf-documents",
        keywords=["pdf", "merge", "combine", "join", "concat", "documents"],
        synonyms=["join pdf", "combine pdf", "stitch pdf"],
        example_intents=["combine two pdfs", "merge my pdf files into one"],
        related_tools=["pdf-splitter", "pdf-compressor", "pdf-page-extractor"],
        input_schema={
            "type": "object",
            "required": ["file_ids"],
            "properties": {
                "file_ids": {"type": "array", "items": {"type": "string"}, "minItems": 2, "maxItems": 20}
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"const": "application/pdf"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded PDFs are processed in an isolated temporary directory and automatically deleted.",
        engine="pypdf",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["application/pdf"],
        max_input_bytes=50 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="pdf-splitter",
        name="PDF Splitter",
        description="Split a PDF into individual pages or custom page ranges bundled as a ZIP archive.",
        category="pdf-documents",
        keywords=["pdf", "split", "separate", "pages", "burst"],
        synonyms=["divide pdf", "break pdf into pages"],
        example_intents=["split a pdf into separate pages", "break up a pdf"],
        related_tools=["pdf-merger", "pdf-page-extractor"],
        input_schema={
            "type": "object",
            "required": ["file_id"],
            "properties": {
                "file_id": {"type": "string"},
                "ranges": {"type": "string", "description": "Optional comma-separated ranges like '1-3,4-6'"},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"const": "application/zip"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded PDF is processed temporarily on the server and automatically deleted.",
        engine="pypdf",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["application/pdf"],
        max_input_bytes=50 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="pdf-compressor",
        name="PDF Compressor",
        description="Reduce PDF file size by compressing content streams and stripping redundant objects.",
        category="pdf-documents",
        keywords=["pdf", "compress", "shrink", "optimize", "smaller", "reduce size"],
        synonyms=["reduce pdf size", "shrink pdf", "minify pdf"],
        example_intents=["make this pdf smaller", "compress my pdf for email"],
        related_tools=["pdf-merger", "pdf-metadata-stripper"],
        input_schema={
            "type": "object",
            "required": ["file_id"],
            "properties": {
                "file_id": {"type": "string"},
                "quality": {"type": "string", "enum": ["light", "balanced", "aggressive"], "default": "balanced"},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"const": "application/pdf"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure=(
            "Uploaded PDF is compressed in an isolated temporary workspace and deleted after expiration."
        ),
        engine="pypdf",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["application/pdf"],
        max_input_bytes=50 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="pdf-rotator",
        name="PDF Rotator",
        description="Rotate all or selected pages in a PDF by 90, 180, or 270 degrees.",
        category="pdf-documents",
        keywords=["pdf", "rotate", "orientation", "turn", "flip"],
        synonyms=["turn pdf pages", "fix upside down pdf"],
        example_intents=["rotate pdf 90 degrees", "fix sideways pdf"],
        related_tools=["pdf-page-extractor", "pdf-merger"],
        input_schema={
            "type": "object",
            "required": ["file_id"],
            "properties": {
                "file_id": {"type": "string"},
                "angle": {"type": "integer", "enum": [90, 180, 270], "default": 90},
                "pages": {"type": "string", "description": "Optional 1-based page list e.g. '1,3-5'"},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"const": "application/pdf"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded PDF is rotated temporarily on the server and automatically deleted.",
        engine="pypdf",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["application/pdf"],
        max_input_bytes=50 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="pdf-page-extractor",
        name="PDF Page Extractor",
        description="Extract a specific subset or range of pages into a new PDF file.",
        category="pdf-documents",
        keywords=["pdf", "extract", "pages", "subset", "slice"],
        synonyms=["pull pages from pdf", "keep specific pdf pages"],
        example_intents=["extract pages 2 to 5 from pdf", "get first page of pdf"],
        related_tools=["pdf-splitter", "pdf-merger"],
        input_schema={
            "type": "object",
            "required": ["file_id"],
            "properties": {
                "file_id": {"type": "string"},
                "pages": {"type": "string", "default": "1", "description": "1-based page specification e.g. '1,3-5'"},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"const": "application/pdf"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded PDF is processed temporarily on the server and deleted automatically.",
        engine="pypdf",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["application/pdf"],
        max_input_bytes=50 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="pdf-metadata-stripper",
        name="PDF Metadata Stripper",
        description="Remove embedded author, producer, and document info metadata from a PDF for privacy.",
        category="pdf-documents",
        keywords=["pdf", "metadata", "privacy", "sanitize", "clean", "strip"],
        synonyms=["remove pdf author", "clean pdf properties"],
        example_intents=["remove personal metadata from my pdf", "scrub pdf info"],
        related_tools=["pdf-compressor", "image-metadata-viewer"],
        input_schema={"type": "object", "required": ["file_id"], "properties": {"file_id": {"type": "string"}}},
        output_schema={"type": "object", "properties": {"mime_type": {"const": "application/pdf"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded PDF is sanitized temporarily on the server and deleted automatically.",
        engine="pypdf",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["application/pdf"],
        max_input_bytes=50 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="image-resizer",
        name="Image Resizer",
        description="Resize images to exact pixel dimensions or percentage while preserving aspect ratio.",
        category="image-studio",
        keywords=["image", "resize", "scale", "dimensions", "width", "height"],
        synonyms=["change image size", "scale photo", "shrink dimensions"],
        example_intents=["resize an image to 800x600", "make photo smaller dimensions"],
        related_tools=["image-compressor", "image-cropper", "image-converter"],
        input_schema={
            "type": "object",
            "required": ["file_id"],
            "properties": {
                "file_id": {"type": "string"},
                "width": {"type": "integer", "minimum": 1, "maximum": 10000},
                "height": {"type": "integer", "minimum": 1, "maximum": 10000},
                "keep_aspect_ratio": {"type": "boolean", "default": True},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"type": "string"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded image is resized temporarily on the server and automatically deleted.",
        engine="pillow",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["image/png", "image/jpeg", "image/webp", "image/bmp", "image/gif"],
        max_input_bytes=25 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="image-compressor",
        name="Image Compressor",
        description="Compress PNG, JPEG, or WebP images with tunable quality settings.",
        category="image-studio",
        keywords=["image", "compress", "optimize", "quality", "smaller", "photo"],
        synonyms=["reduce image file size", "optimize photo"],
        example_intents=["make this jpg smaller", "compress image for web"],
        related_tools=["image-resizer", "image-converter"],
        input_schema={
            "type": "object",
            "required": ["file_id"],
            "properties": {
                "file_id": {"type": "string"},
                "quality": {"type": "integer", "minimum": 10, "maximum": 95, "default": 75},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"type": "string"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded image is compressed temporarily on the server and automatically deleted.",
        engine="pillow",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["image/png", "image/jpeg", "image/webp"],
        max_input_bytes=25 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="image-cropper",
        name="Image Cropper",
        description="Crop a rectangular region from an image using pixel coordinates.",
        category="image-studio",
        keywords=["image", "crop", "trim", "cut", "region"],
        synonyms=["cut photo", "trim image"],
        example_intents=["crop an image", "cut out part of a photo"],
        related_tools=["image-resizer", "image-converter"],
        input_schema={
            "type": "object",
            "required": ["file_id"],
            "properties": {
                "file_id": {"type": "string"},
                "left": {"type": "integer", "minimum": 0},
                "top": {"type": "integer", "minimum": 0},
                "right": {"type": "integer", "minimum": 1},
                "bottom": {"type": "integer", "minimum": 1},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"type": "string"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded image is cropped temporarily on the server and automatically deleted.",
        engine="pillow",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["image/png", "image/jpeg", "image/webp", "image/bmp"],
        max_input_bytes=25 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="image-converter",
        name="Image Converter",
        description="Convert images between PNG, JPEG, WebP, BMP, and GIF formats.",
        category="image-studio",
        keywords=["image", "convert", "png", "jpg", "jpeg", "webp", "format"],
        synonyms=["png to webp", "jpg to png", "convert photo format"],
        example_intents=["convert png to webp", "change jpg to png"],
        related_tools=["image-compressor", "image-resizer"],
        input_schema={
            "type": "object",
            "required": ["file_id"],
            "properties": {
                "file_id": {"type": "string"},
                "target_format": {"type": "string", "enum": ["png", "jpeg", "webp", "bmp", "gif"], "default": "webp"},
                "quality": {"type": "integer", "minimum": 10, "maximum": 100, "default": 85},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"type": "string"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded image is converted temporarily on the server and automatically deleted.",
        engine="pillow",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["image/png", "image/jpeg", "image/webp", "image/bmp", "image/gif", "image/tiff"],
        max_input_bytes=25 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="image-to-base64",
        name="Image to Base64",
        description="Encode an image into a Base64 data URI string ready for HTML or CSS.",
        category="image-studio",
        keywords=["image", "base64", "data uri", "encode", "embed"],
        synonyms=["convert image to base64", "inline image"],
        example_intents=["turn a png into base64", "get data url for image"],
        related_tools=["base64-codec", "image-converter"],
        input_schema={"type": "object", "required": ["file_id"], "properties": {"file_id": {"type": "string"}}},
        output_schema={"type": "object", "properties": {"mime_type": {"const": "text/plain"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded image is encoded temporarily on the server and automatically deleted.",
        engine="pillow",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["image/png", "image/jpeg", "image/webp", "image/gif"],
        max_input_bytes=10 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="image-metadata-viewer",
        name="Image Metadata Viewer",
        description="Inspect image dimensions, color mode, format, and safe EXIF metadata as JSON.",
        category="image-studio",
        keywords=["image", "metadata", "exif", "inspect", "dimensions", "info"],
        synonyms=["view photo exif", "check image properties"],
        example_intents=["see exif metadata of a photo", "check image resolution"],
        related_tools=["pdf-metadata-stripper", "image-converter"],
        input_schema={"type": "object", "required": ["file_id"], "properties": {"file_id": {"type": "string"}}},
        output_schema={"type": "object", "properties": {"mime_type": {"const": "application/json"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded image is inspected temporarily on the server and automatically deleted.",
        engine="pillow",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["image/png", "image/jpeg", "image/webp", "image/gif", "image/tiff", "image/bmp"],
        max_input_bytes=25 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="qr-generator",
        name="QR Code Generator",
        description="Generate crisp PNG or SVG QR codes for URLs, Wi-Fi credentials, or text.",
        category="qr-barcode",
        keywords=["qr", "qrcode", "barcode", "wifi", "url", "generate"],
        synonyms=["make qr code", "create qr"],
        example_intents=["generate a qr code for my website", "create a wifi qr code"],
        related_tools=["qr-reader"],
        input_schema={
            "type": "object",
            "required": ["text"],
            "properties": {
                "text": {"type": "string", "minLength": 1, "maxLength": 2048},
                "format": {"type": "string", "enum": ["png", "svg"], "default": "png"},
                "box_size": {"type": "integer", "minimum": 2, "maximum": 30, "default": 10},
                "border": {"type": "integer", "minimum": 1, "maximum": 10, "default": 4},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"enum": ["image/png", "image/svg+xml"]}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="QR payload is rendered temporarily on the server and cleaned up automatically.",
        engine="qrcode",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["text/plain"],
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="qr-reader",
        name="QR Code Reader",
        description="Scan and decode QR codes directly on your device.",
        category="qr-barcode",
        keywords=["qr", "scan", "decode", "read", "barcode"],
        synonyms=["scan qr image", "read qr code"],
        example_intents=["decode a qr code image", "read what is inside a qr code"],
        related_tools=["qr-generator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Runs entirely in your browser. Files never leave your device.",
        engine="browser-webapi",
        server_executable=False,
    ),
    ToolDefinition(
        id="archive-inspector",
        name="Safe Archive Inspector",
        description="Inspect ZIP archive entries safely without extracting, checking for path traversal and zip bombs.",
        category="security-privacy",
        keywords=["zip", "archive", "inspect", "security", "contents", "list"],
        synonyms=["check zip safely", "view zip contents"],
        example_intents=["see what is inside a zip file safely", "check zip for malware paths"],
        related_tools=["password-generator", "hash-generator"],
        input_schema={"type": "object", "required": ["file_id"], "properties": {"file_id": {"type": "string"}}},
        output_schema={"type": "object", "properties": {"mime_type": {"const": "application/json"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Uploaded archive is inspected in-memory without disk extraction and deleted automatically.",
        engine="python-zipfile-safe",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["application/zip"],
        max_input_bytes=50 * 1024 * 1024,
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="password-generator",
        name="Password Generator",
        description="Generate cryptographically strong random passwords locally in your browser.",
        category="security-privacy",
        keywords=["password", "random", "secure", "generator", "passphrase"],
        synonyms=["strong password", "create password"],
        example_intents=["generate a strong random password"],
        related_tools=["hash-generator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Generated locally using Web Crypto API. Passwords never leave your device.",
        engine="browser-webcrypto",
        server_executable=False,
    ),
    ToolDefinition(
        id="hash-generator",
        name="Hash & Checksum Generator",
        description="Compute SHA-256, SHA-512, and SHA-1 digests locally using browser cryptography.",
        category="security-privacy",
        keywords=["hash", "sha256", "sha512", "checksum", "digest"],
        synonyms=["verify file checksum", "sha256 hash"],
        example_intents=["get sha256 checksum of text or file"],
        related_tools=["password-generator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Computed locally using Web Crypto API. Inputs never leave your device.",
        engine="browser-webcrypto",
        server_executable=False,
    ),
    ToolDefinition(
        id="json-formatter",
        name="JSON Formatter & Validator",
        description="Format, minify, and validate JSON payloads with clear syntax diagnostics.",
        category="developer-tools",
        keywords=["json", "format", "pretty", "validate", "lint", "minify"],
        synonyms=["beautify json", "check json syntax"],
        example_intents=["pretty print json", "validate my json string"],
        related_tools=["base64-codec", "jwt-decoder"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Runs entirely in your browser. Data never leaves your device.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="base64-codec",
        name="Base64 Encoder & Decoder",
        description="Encode and decode UTF-8 text or binary data in standard or URL-safe Base64.",
        category="developer-tools",
        keywords=["base64", "encode", "decode", "b64"],
        synonyms=["base64 decode", "base64 encode"],
        example_intents=["decode a base64 string", "encode text to base64"],
        related_tools=["image-to-base64", "jwt-decoder"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Runs entirely in your browser. Data never leaves your device.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="uuid-generator",
        name="UUID Generator",
        description="Generate RFC 4122 v4 and v7 unique identifiers in bulk.",
        category="developer-tools",
        keywords=["uuid", "guid", "unique", "id", "v4", "v7"],
        synonyms=["guid generator", "random uuid"],
        example_intents=["generate 10 uuids"],
        related_tools=["password-generator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Generated locally in your browser.",
        engine="browser-webcrypto",
        server_executable=False,
    ),
    ToolDefinition(
        id="jwt-decoder",
        name="JWT Decoder",
        description="Inspect JWT headers and payload claims locally without sending tokens to any server.",
        category="developer-tools",
        keywords=["jwt", "token", "decode", "claims", "auth"],
        synonyms=["inspect jwt", "parse json web token"],
        example_intents=["decode a jwt token safely"],
        related_tools=["base64-codec", "json-formatter"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Decoded strictly on your device. Tokens are never transmitted.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="regex-tester",
        name="Regex Tester",
        description="Test regular expressions against sample text with live match highlighting.",
        category="developer-tools",
        keywords=["regex", "regexp", "pattern", "match", "test"],
        synonyms=["regular expression tester"],
        example_intents=["test a regular expression"],
        related_tools=["text-diff"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Runs entirely in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="word-counter",
        name="Word & Character Counter",
        description="Count words, characters, sentences, paragraphs, and estimated reading time.",
        category="text-writing",
        keywords=["word", "character", "count", "reading time", "text"],
        synonyms=["letter counter", "word count"],
        example_intents=["count words in my essay"],
        related_tools=["case-converter", "text-diff"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Runs entirely in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="case-converter",
        name="Case Converter",
        description="Convert text between Title Case, UPPERCASE, lowercase, camelCase, snake_case, and kebab-case.",
        category="text-writing",
        keywords=["case", "uppercase", "lowercase", "title", "camel", "snake"],
        synonyms=["change text case", "capitalize text"],
        example_intents=["convert text to snake case", "make text uppercase"],
        related_tools=["word-counter"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Runs entirely in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="text-diff",
        name="Text Diff Comparator",
        description="Generate a unified diff comparing two text documents or versions.",
        category="text-writing",
        keywords=["diff", "compare", "text", "changes", "patch"],
        synonyms=["compare two texts", "find text differences"],
        example_intents=["compare two paragraphs for differences", "diff two configs"],
        related_tools=["word-counter", "regex-tester"],
        input_schema={
            "type": "object",
            "required": ["text", "secondary_text"],
            "properties": {
                "text": {"type": "string"},
                "secondary_text": {"type": "string"},
            },
        },
        output_schema={"type": "object", "properties": {"mime_type": {"const": "text/plain"}}},
        processing_mode="server",
        privacy_mode="server-temporary",
        privacy_disclosure="Diff is computed temporarily and deleted after retention expires.",
        engine="python-difflib",
        server_executable=True,
        version="1.0.0",
        supported_mime_types=["text/plain"],
        retention_seconds=1800,
    ),
    ToolDefinition(
        id="emi-calculator",
        name="EMI Calculator",
        description="Calculate monthly loan installments, total interest, and amortization breakdown.",
        category="calculators-converters",
        keywords=["emi", "loan", "mortgage", "interest", "monthly payment"],
        synonyms=["loan calculator", "installment calculator"],
        example_intents=["calculate monthly emi for home loan"],
        related_tools=["compound-interest-calculator", "percentage-calculator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Calculated locally in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="gst-calculator",
        name="GST Calculator",
        description="Calculate inclusive and exclusive GST amounts and net pricing instantly.",
        category="calculators-converters",
        keywords=["gst", "tax", "invoice", "vat", "calculator"],
        synonyms=["tax calculator", "add gst", "remove gst"],
        example_intents=["calculate 18 percent gst on amount"],
        related_tools=["percentage-calculator", "emi-calculator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Calculated locally in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="percentage-calculator",
        name="Percentage Calculator",
        description="Compute percentage increase, decrease, ratios, and parts of a whole.",
        category="calculators-converters",
        keywords=["percentage", "percent", "ratio", "discount", "math"],
        synonyms=["percent change", "discount calculator"],
        example_intents=["what is 15 percent of 240"],
        related_tools=["gst-calculator", "compound-interest-calculator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Calculated locally in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="age-calculator",
        name="Age Calculator",
        description="Calculate exact age in years, months, days, and upcoming birthday countdown.",
        category="calculators-converters",
        keywords=["age", "birthday", "date", "dob", "years"],
        synonyms=["how old am i", "date of birth calculator"],
        example_intents=["calculate exact age from date of birth"],
        related_tools=["percentage-calculator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Calculated locally in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="compound-interest-calculator",
        name="Compound Interest Calculator",
        description="Project investment growth with customizable compounding frequency and contributions.",
        category="calculators-converters",
        keywords=["compound", "interest", "investment", "savings", "finance"],
        synonyms=["sip growth", "interest projection"],
        example_intents=["calculate compound interest over 10 years"],
        related_tools=["emi-calculator", "percentage-calculator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Calculated locally in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="color-palette-generator",
        name="Color Palette Generator",
        description="Generate harmonious color palettes with WCAG contrast checks.",
        category="design-color",
        keywords=["color", "palette", "scheme", "design", "contrast", "wcag"],
        synonyms=["color scheme", "palette maker"],
        example_intents=["generate a harmonious color palette"],
        related_tools=["hex-rgb-converter"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Runs entirely in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="hex-rgb-converter",
        name="HEX / RGB / HSL Converter",
        description="Convert color codes accurately between HEX, RGB, and HSL formats.",
        category="design-color",
        keywords=["hex", "rgb", "hsl", "color", "convert", "css"],
        synonyms=["hex to rgb", "rgb to hex"],
        example_intents=["convert hex color to rgb"],
        related_tools=["color-palette-generator"],
        processing_mode="local",
        privacy_mode="device-only",
        privacy_disclosure="Runs entirely in your browser.",
        engine="browser-js",
        server_executable=False,
    ),
    ToolDefinition(
        id="ai-summarizer",
        name="AI Text Summarizer",
        description="Condense long text into concise bullet points or executive summaries.",
        category="ai-studio",
        keywords=["ai", "summarize", "summary", "tldr", "condense"],
        synonyms=["tldr generator", "shorten article"],
        example_intents=["summarize this long article", "give me key takeaways"],
        related_tools=["ai-rewriter", "ai-translator"],
        processing_mode="ai",
        privacy_mode="third-party-ai",
        privacy_disclosure="Input text is sent via the BOP backend to the configured AI provider.",
        engine="ai-provider",
        server_executable=False,
        availability="beta",
    ),
    ToolDefinition(
        id="ai-translator",
        name="AI Translator",
        description="Translate text accurately while preserving tone and context.",
        category="ai-studio",
        keywords=["ai", "translate", "language", "localize"],
        synonyms=["language translator"],
        example_intents=["translate this paragraph to spanish"],
        related_tools=["ai-rewriter", "ai-summarizer"],
        processing_mode="ai",
        privacy_mode="third-party-ai",
        privacy_disclosure="Input text is sent via the BOP backend to the configured AI provider.",
        engine="ai-provider",
        server_executable=False,
        availability="beta",
    ),
    ToolDefinition(
        id="ai-rewriter",
        name="AI Rewriter & Grammar Assistant",
        description="Improve clarity, fix grammar, or adapt writing tone.",
        category="ai-studio",
        keywords=["ai", "rewrite", "grammar", "paraphrase", "tone", "edit"],
        synonyms=["fix grammar", "rephrase text", "polish email"],
        example_intents=["make this email sound more professional", "fix grammar mistakes"],
        related_tools=["ai-summarizer", "word-counter"],
        processing_mode="ai",
        privacy_mode="third-party-ai",
        privacy_disclosure="Input text is sent via the BOP backend to the configured AI provider.",
        engine="ai-provider",
        server_executable=False,
        availability="beta",
    ),
    ToolDefinition(
        id="ai-code-explainer",
        name="AI Code Explainer",
        description="Explain unfamiliar code snippets line-by-line in plain language.",
        category="ai-studio",
        keywords=["ai", "code", "explain", "developer", "understand"],
        synonyms=["explain this code", "what does this function do"],
        example_intents=["explain what this python function does"],
        related_tools=["json-formatter", "regex-tester"],
        processing_mode="ai",
        privacy_mode="third-party-ai",
        privacy_disclosure="Input code is sent via the BOP backend to the configured AI provider.",
        engine="ai-provider",
        server_executable=False,
        availability="beta",
    ),
]


class ToolCatalogService:
    def __init__(self) -> None:
        all_tools = [*_TOOLS_RAW, *EXTENDED_TOOLS]
        self._tools: dict[str, ToolDefinition] = {tool.id: tool for tool in all_tools}
        counts: dict[str, int] = {}
        for tool in all_tools:
            counts[tool.category] = counts.get(tool.category, 0) + 1
        self._categories: list[CategoryDefinition] = [
            cat.model_copy(update={"tool_count": counts.get(cat.id, 0)})
            for cat in sorted(_CATEGORIES_RAW, key=lambda c: c.sort_order)
        ]

    def list_categories(self) -> list[CategoryDefinition]:
        return list(self._categories)

    def list_tools(
        self,
        *,
        category: str | None = None,
        processing_mode: ProcessingMode | None = None,
        privacy_mode: PrivacyMode | None = None,
        availability: ToolAvailability | None = None,
        server_executable: bool | None = None,
    ) -> list[ToolDefinition]:
        results = list(self._tools.values())
        if category:
            results = [t for t in results if t.category == category]
        if processing_mode:
            results = [t for t in results if t.processing_mode == processing_mode]
        if privacy_mode:
            results = [t for t in results if t.privacy_mode == privacy_mode]
        if availability:
            results = [t for t in results if t.availability == availability]
        if server_executable is not None:
            results = [t for t in results if t.server_executable is server_executable]
        return results

    def get_tool(self, tool_id: str) -> ToolDefinition:
        tool = self._tools.get(tool_id)
        if tool is None:
            raise NotFoundError(
                code="TOOL_NOT_FOUND",
                message=f"Tool '{tool_id}' is not registered in the BOP catalog.",
            )
        return tool

    def search(
        self,
        query: str,
        *,
        category: str | None = None,
        limit: int = 10,
    ) -> list[SearchMatch]:
        cleaned = query.strip().lower()
        if not cleaned:
            tools = self.list_tools(category=category)[:limit]
            return [
                SearchMatch(tool=t, score=1.0, match_reasons=["catalog_default"])
                for t in tools
            ]

        query_tokens = _tokenize(cleaned)
        matches: list[SearchMatch] = []

        for tool in self.list_tools(category=category):
            score = 0.0
            reasons: list[str] = []

            name_lower = tool.name.lower()
            id_lower = tool.id.lower()

            if cleaned in (id_lower, name_lower):
                score += 100.0
                reasons.append("exact_name_match")
            elif cleaned in name_lower or cleaned in id_lower:
                score += 55.0
                reasons.append("name_substring_match")
            for syn in tool.synonyms:
                syn_lower = syn.lower()
                if cleaned == syn_lower:
                    score += 70.0
                    reasons.append(f"synonym:{syn}")
                    break
                if cleaned in syn_lower or syn_lower in cleaned:
                    score += 40.0
                    reasons.append(f"synonym:{syn}")
                    break
            for intent in tool.example_intents:
                intent_tokens = _tokenize(intent)
                overlap = query_tokens & intent_tokens
                if len(overlap) >= 2:
                    score += 20.0 + 6.0 * len(overlap)
                    reasons.append(f"intent_match:{intent}")
                    break
            kw_tokens = set()
            for kw in tool.keywords:
                kw_tokens.update(_tokenize(kw))
            kw_overlap = query_tokens & kw_tokens
            if kw_overlap:
                score += 14.0 * len(kw_overlap)
                reasons.append(f"keywords:{','.join(sorted(kw_overlap))}")
            desc_tokens = _tokenize(tool.description) | _tokenize(tool.category)
            desc_overlap = query_tokens & desc_tokens
            if desc_overlap:
                score += 5.0 * len(desc_overlap)
                if not reasons:
                    reasons.append("description_match")

            if score > 0:
                matches.append(
                    SearchMatch(tool=tool, score=round(score, 2), match_reasons=reasons)
                )

        matches.sort(key=lambda m: (-m.score, m.tool.name))
        return matches[:limit]