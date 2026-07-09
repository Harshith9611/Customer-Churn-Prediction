import { useState } from "react";
import { X, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PresentationModeProps {
  slides: React.ReactNode[];
  onClose: () => void;
}

export function PresentationMode({ slides, onClose }: PresentationModeProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const prev = () => setCurrentSlide(prev => Math.max(0, prev - 1));
  const next = () => setCurrentSlide(prev => Math.min(slides.length - 1, prev + 1));

  return (
    <div className="fixed inset-0 bg-background z-50 overflow-y-auto p-10 flex flex-col justify-between">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-border/40 pb-4">
        <div className="flex items-center gap-2">
          <Play className="h-5 w-5 text-primary" />
          <h1 className="text-xl font-black tracking-tight">Executive Presentation Mode</h1>
          <span className="text-xs text-muted-foreground ml-3">
            Slide {currentSlide + 1} of {slides.length}
          </span>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-9 w-9">
          <X className="h-5 w-5" />
        </Button>
      </div>

      {/* Slide viewport */}
      <div className="flex-1 my-10 flex items-center justify-center min-h-[450px]">
        <div className="w-full max-w-4xl p-6 glass-card rounded-xl border border-primary/10 shadow-2xl transition-all duration-300">
          {slides[currentSlide]}
        </div>
      </div>

      {/* Slide Navigation footer */}
      <div className="flex items-center justify-between border-t border-border/40 pt-4">
        <span className="text-xs text-muted-foreground">
          Use the keys/controls to toggle slides.
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={prev} disabled={currentSlide === 0}>
            <ChevronLeft className="mr-1 h-4 w-4" /> Previous
          </Button>
          <Button variant="outline" size="sm" onClick={next} disabled={currentSlide === slides.length - 1}>
            Next <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
