export interface StudyPeriod {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  examType: string;
}

export interface Subject {
    id?: string; // Database ID
    name: string;
    icon: any; // Can be React.ElementType or string (URL)
    image?: string;
    count: number;
    color: string;
    periodIds: string[];
    examDate?: Date;
}
