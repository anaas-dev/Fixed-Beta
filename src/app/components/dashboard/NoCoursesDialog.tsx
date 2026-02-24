import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { BookOpen, Plus } from "lucide-react";

interface NoCoursesDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onAddCourse?: () => void;
}

export function NoCoursesDialog({ isOpen, onOpenChange, onAddCourse }: NoCoursesDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="bg-gradient-to-br from-purple-900/95 to-indigo-900/95 border-purple-500/30 text-white max-w-md">
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-purple-400" />
            </div>
          </div>
          <DialogTitle className="text-center text-2xl">No Courses to Practice</DialogTitle>
          <DialogDescription className="text-center text-purple-200 pt-2">
            You don't have any courses to learn or review at the moment.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 pt-4">
          <p className="text-sm text-purple-300 text-center">
            Import your first course to get started with your learning journey!
          </p>
          
          <div className="flex flex-col gap-2">
            {onAddCourse && (
              <Button
                onClick={() => {
                  onOpenChange(false);
                  onAddCourse();
                }}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Course
              </Button>
            )}
            
            <Button
              onClick={() => onOpenChange(false)}
              variant="outline"
              className="w-full border-purple-500/30 hover:bg-purple-500/10"
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}