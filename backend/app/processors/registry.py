from __future__ import annotations
from app.config import Settings
from app.processors.academic.processor import (
    CitationGeneratorProcessor,
    FlashcardExporterProcessor,
    GpaCalculatorProcessor,
    GradeNeededCalculatorProcessor,
    PomodoroPlannerProcessor,
    ReadabilityAnalyzerProcessor,
    StudyScheduleBuilderProcessor,
)
from app.processors.base import ProcessorRegistry
from app.processors.data.processor import (
    CsvCleanerProcessor,
    CsvToJsonProcessor,
    JsonFormatterServerProcessor,
    JsonToCsvProcessor,
    MarkdownToHtmlProcessor,
    SqlFormatterProcessor,
    TextStatsCleanerProcessor,
    XmlToJsonProcessor,
)
from app.processors.documents.processor import (
    ArchiveInspectorProcessor,
    TextDiffProcessor,
)
from app.processors.images.extra import (
    FaviconGeneratorProcessor,
    ImageFiltersProcessor,
    ImagePaletteExtractorProcessor,
    ImageRotatorProcessor,
    ImageStripExifProcessor,
    ImageWatermarkProcessor,
    SocialImageResizerProcessor,
)
from app.processors.images.processor import (
    ImageCompressorProcessor,
    ImageConverterProcessor,
    ImageCropperProcessor,
    ImageMetadataViewerProcessor,
    ImageResizerProcessor,
    ImageToBase64Processor,
)
from app.processors.pdf.extra import (
    ImagesToPdfProcessor,
    PdfPageCounterProcessor,
    PdfPasswordProtectProcessor,
    PdfRemovePagesProcessor,
    PdfReverserProcessor,
    PdfTextExtractorProcessor,
)
from app.processors.pdf.processor import (
    PdfCompressorProcessor,
    PdfMergerProcessor,
    PdfMetadataStripperProcessor,
    PdfPageExtractorProcessor,
    PdfRotatorProcessor,
    PdfSplitterProcessor,
)
from app.processors.qr.processor import QrGeneratorProcessor
from app.processors.security.processor import (
    FileChecksumProcessor,
    PasswordStrengthAuditProcessor,
    UtmBuilderProcessor,
    VcardQrGeneratorProcessor,
    WifiQrGeneratorProcessor,
    ZipBundlerProcessor,
)


def build_processor_registry(settings: Settings) -> ProcessorRegistry:
    registry = ProcessorRegistry()
    for processor in (
        PdfMergerProcessor(),
        PdfSplitterProcessor(),
        PdfCompressorProcessor(),
        PdfRotatorProcessor(),
        PdfPageExtractorProcessor(),
        PdfMetadataStripperProcessor(),
        PdfTextExtractorProcessor(),
        PdfPageCounterProcessor(),
        PdfReverserProcessor(),
        PdfRemovePagesProcessor(),
        ImagesToPdfProcessor(),
        PdfPasswordProtectProcessor(),
        ImageResizerProcessor(),
        ImageCompressorProcessor(),
        ImageCropperProcessor(),
        ImageConverterProcessor(),
        ImageToBase64Processor(),
        ImageMetadataViewerProcessor(),
        ImageRotatorProcessor(),
        ImageFiltersProcessor(),
        ImageWatermarkProcessor(),
        ImageStripExifProcessor(),
        FaviconGeneratorProcessor(),
        ImagePaletteExtractorProcessor(),
        SocialImageResizerProcessor(),
        CitationGeneratorProcessor(),
        GpaCalculatorProcessor(),
        GradeNeededCalculatorProcessor(),
        ReadabilityAnalyzerProcessor(),
        StudyScheduleBuilderProcessor(),
        PomodoroPlannerProcessor(),
        FlashcardExporterProcessor(),
        TextDiffProcessor(),
        CsvToJsonProcessor(),
        JsonToCsvProcessor(),
        CsvCleanerProcessor(),
        MarkdownToHtmlProcessor(),
        JsonFormatterServerProcessor(),
        XmlToJsonProcessor(),
        TextStatsCleanerProcessor(),
        SqlFormatterProcessor(),
        ArchiveInspectorProcessor(settings),
        QrGeneratorProcessor(),
        FileChecksumProcessor(),
        WifiQrGeneratorProcessor(),
        VcardQrGeneratorProcessor(),
        UtmBuilderProcessor(),
        PasswordStrengthAuditProcessor(),
        ZipBundlerProcessor(),
    ):
        registry.register(processor)
    return registry
