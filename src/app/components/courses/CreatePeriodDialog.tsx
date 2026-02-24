import { useState, useEffect } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from "date-fns";
import { cn } from "../ui/utils";
import type { StudyPeriod } from './StudyPeriods';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Calendar } from "../ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

interface CreatePeriodDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onAddPeriod: (period: StudyPeriod) => void;
  periodToEdit?: StudyPeriod | null;
  onEditPeriod?: (period: StudyPeriod) => void;
}

export function CreatePeriodDialog({
  isOpen,
  onOpenChange,
  onAddPeriod,
  periodToEdit,
  onEditPeriod
}: CreatePeriodDialogProps) {
  const [periodName, setPeriodName] = useState("");
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [examType, setExamType] = useState<string>("Midterm");

  useEffect(() => {
    if (isOpen) {
        if (periodToEdit) {
            setPeriodName(periodToEdit.name);
            setStartDate(periodToEdit.startDate);
            setEndDate(periodToEdit.endDate);
            setExamType(periodToEdit.examType || "Midterm");
        } else {
            // Reset form
            setPeriodName("");
            setStartDate(undefined);
            setEndDate(undefined);
            setExamType("Midterm");
        }
    }
  }, [isOpen, periodToEdit]);

  const handleSubmit = () => {
    if (!periodName || !startDate || !endDate) return;

    if (periodToEdit && onEditPeriod) {
      onEditPeriod({
          ...periodToEdit,
          name: periodName,
          startDate,
          endDate,
          examType
      });
    } else {
      const newPeriod: StudyPeriod = {
        id: Math.random().toString(36).substr(2, 9),
        name: periodName,
        startDate,
        endDate,
        examType
      };
      onAddPeriod(newPeriod);
    }

    onOpenChange(false);
  };

  return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[425px] bg-[#1e1b4b] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{periodToEdit ? "Edit Study Period" : "Create Study Period"}</DialogTitle>
            <DialogDescription className="text-white/60">
              {periodToEdit ? "Update the details of your study period." : "Set the timeline for your academic period to track your progress effectively."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 py-4">
            <div className="grid gap-2">
              <Label htmlFor="period-name" className="text-white">Period Name</Label>
              <Input
                id="period-name"
                value={periodName}
                onChange={(e) => setPeriodName(e.target.value)}
                placeholder="e.g., Fall Semester 2024"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-purple-500 focus:ring-purple-500/20"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="examType" className="text-white">Exam Type</Label>
              <Select value={examType} onValueChange={setExamType}>
                <SelectTrigger className="w-full bg-white/5 border-white/10 text-white">
                  <SelectValue placeholder="Select exam type" />
                </SelectTrigger>
                <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                  <SelectItem value="Quiz">Quiz</SelectItem>
                  <SelectItem value="Midterm">Midterm</SelectItem>
                  <SelectItem value="Major exam">Major exam</SelectItem>
                  <SelectItem value="Competition">Competition</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label className="text-white">Start Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white",
                      !startDate && "text-white/40"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-[#1e1b4b] border-white/10 text-white" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    initialFocus
                    className="bg-[#1e1b4b] text-white"
                    classNames={{
                      selected: "bg-white text-[#1e1b4b] hover:bg-white/90 focus:bg-white/90 font-bold",
                      today: "bg-white/10 text-white",
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="grid gap-2">
              <Label className="text-white">Exam Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white",
                      !endDate && "text-white/40"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-[#1e1b4b] border-white/10 text-white" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    initialFocus
                    className="bg-[#1e1b4b] text-white"
                    classNames={{
                      selected: "bg-white text-[#1e1b4b] hover:bg-white/90 focus:bg-white/90 font-bold",
                      today: "bg-white/10 text-white",
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <DialogFooter>
            <Button 
                onClick={handleSubmit} 
                className="bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] hover:opacity-90 transition-opacity text-white border-none"
            >
              {periodToEdit ? "Update Period" : "Create Period"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}