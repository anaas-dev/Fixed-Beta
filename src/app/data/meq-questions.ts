
export interface MEQQuestion {
  id: string;
  question: string;
  options: {
    label: string;
    score: number;
  }[];
}

export const MEQ_QUESTIONS: MEQQuestion[] = [
  {
    id: "Q1",
    question: "Considering only your own \"feeling best\" rhythm, at what time would you get up if you were entirely free to plan your day?",
    options: [
      { label: "5:00 AM - 6:30 AM", score: 5 },
      { label: "6:30 AM - 7:45 AM", score: 4 },
      { label: "7:45 AM - 9:45 AM", score: 3 },
      { label: "9:45 AM - 11:00 AM", score: 2 },
      { label: "11:00 AM - 12:00 PM", score: 1 }
    ]
  },
  {
    id: "Q2",
    question: "Considering only your own \"feeling best\" rhythm, at what time would you go to bed if you were entirely free to plan your evening?",
    options: [
      { label: "8:00 PM - 9:00 PM", score: 5 },
      { label: "9:00 PM - 10:15 PM", score: 4 },
      { label: "10:15 PM - 12:30 AM", score: 3 },
      { label: "12:30 AM - 1:45 AM", score: 2 },
      { label: "1:45 AM - 3:00 AM", score: 1 }
    ]
  },
  {
    id: "Q3",
    question: "If there is a specific time at which you have to get up in the morning, to what extent are you dependent on being woken up by an alarm clock?",
    options: [
      { label: "Not at all dependent", score: 4 },
      { label: "Slightly dependent", score: 3 },
      { label: "Fairly dependent", score: 2 },
      { label: "Very dependent", score: 1 }
    ]
  },
  {
    id: "Q4",
    question: "Assuming adequate environmental conditions, how easy do you find it to get up in the morning?",
    options: [
      { label: "Not at all easy", score: 1 },
      { label: "Not very easy", score: 2 },
      { label: "Fairly easy", score: 3 },
      { label: "Very easy", score: 4 }
    ]
  },
  {
    id: "Q5",
    question: "How alert do you feel during the first half hour after having woken up in the morning?",
    options: [
      { label: "Not at all alert", score: 1 },
      { label: "Slightly alert", score: 2 },
      { label: "Fairly alert", score: 3 },
      { label: "Very alert", score: 4 }
    ]
  },
  {
    id: "Q6",
    question: "How is your appetite during the first half-hour after having woken up in the morning?",
    options: [
      { label: "Very poor", score: 1 },
      { label: "Fairly poor", score: 2 },
      { label: "Fairly good", score: 3 },
      { label: "Very good", score: 4 }
    ]
  },
  {
    id: "Q7",
    question: "During the first half-hour after having woken up in the morning, how tired do you feel?",
    options: [
      { label: "Very tired", score: 1 },
      { label: "Fairly tired", score: 2 },
      { label: "Fairly refreshed", score: 3 },
      { label: "Very refreshed", score: 4 }
    ]
  },
  {
    id: "Q8",
    question: "When you have no commitments the next day, at what time do you go to bed compared to your usual bedtime?",
    options: [
      { label: "Seldom or never later", score: 4 },
      { label: "Less than one hour later", score: 3 },
      { label: "1-2 hours later", score: 2 },
      { label: "More than 2 hours later", score: 1 }
    ]
  },
  {
    id: "Q9",
    question: "You have decided to engage in some physical exercise. A friend suggests that you do this one hour twice a week and the best time for him is between 7:00-8:00 AM. Bearing in mind nothing else but your own \"clock,\" how do you think you would perform?",
    options: [
      { label: "Would be in good form", score: 4 },
      { label: "Would be in reasonable form", score: 3 },
      { label: "Would find it difficult", score: 2 },
      { label: "Would find it very difficult", score: 1 }
    ]
  },
  {
    id: "Q10",
    question: "At what time in the evening do you feel tired and as a result in need of sleep?",
    options: [
      { label: "8:00 PM - 9:00 PM", score: 5 },
      { label: "9:00 PM - 10:15 PM", score: 4 },
      { label: "10:15 PM - 12:45 AM", score: 3 },
      { label: "12:45 AM - 2:00 AM", score: 2 },
      { label: "2:00 AM - 3:00 AM", score: 1 }
    ]
  },
  {
    id: "Q11",
    question: "You wish to be at your peak performance for a test which you know is going to be mentally exhausting and lasting for two hours. You are entirely free to plan your day and considering only your own \"clock,\" which one of the four testing times would you choose?",
    options: [
      { label: "8:00 AM - 10:00 AM", score: 6 },
      { label: "11:00 AM - 1:00 PM", score: 4 },
      { label: "3:00 PM - 5:00 PM", score: 2 },
      { label: "7:00 PM - 9:00 PM", score: 0 }
    ]
  },
  {
    id: "Q12",
    question: "If you went to bed at 11:00 PM at what level of tiredness would you be?",
    options: [
      { label: "Not at all tired", score: 0 },
      { label: "A little tired", score: 2 },
      { label: "Fairly tired", score: 3 },
      { label: "Very tired", score: 5 }
    ]
  },
  {
    id: "Q13",
    question: "For some reason you have gone to bed several hours later than usual, but there is no need to get up at any particular time the next morning. Which ONE of the following events are you most likely to experience?",
    options: [
      { label: "Will wake up at usual time and will NOT fall asleep", score: 4 },
      { label: "Will wake up at usual time and will doze thereafter", score: 3 },
      { label: "Will wake up at usual time but will fall asleep again", score: 2 },
      { label: "Will NOT wake up until later than usual", score: 1 }
    ]
  },
  {
    id: "Q14",
    question: "One night you have to remain awake between 4:00-6:00 AM in order to carry out a night watch. You have no commitments the next day. Which ONE of the following alternatives will suit you best?",
    options: [
      { label: "Would NOT go to bed until the watch was over", score: 1 },
      { label: "Would take a nap before and sleep after", score: 2 },
      { label: "Would take a good sleep before and nap after", score: 3 },
      { label: "Would sleep only before the watch", score: 4 }
    ]
  },
  {
    id: "Q15",
    question: "You have to do two hours of hard physical work. You are entirely free to plan your day and considering only your own \"clock\" which ONE of the following times would you choose?",
    options: [
      { label: "8:00 AM - 10:00 AM", score: 4 },
      { label: "11:00 AM - 1:00 PM", score: 3 },
      { label: "3:00 PM - 5:00 PM", score: 2 },
      { label: "7:00 PM - 9:00 PM", score: 1 }
    ]
  },
  {
    id: "Q16",
    question: "You have decided to engage in hard physical exercise. A friend suggests that you do this for one hour twice a week and the best time for him is between 10:00-11:00 PM. Bearing in mind nothing else but your own \"clock,\" how well do you think you would perform?",
    options: [
      { label: "Would be in good form", score: 1 },
      { label: "Would be in reasonable form", score: 2 },
      { label: "Would find it difficult", score: 3 },
      { label: "Would find it very difficult", score: 4 }
    ]
  },
  {
    id: "Q17",
    question: "Suppose that you can choose your own work hours. Assume that you work a FIVE hour day (including breaks) and that your job is interesting and paid by results. Which FIVE CONSECUTIVE HOURS would you select?",
    options: [
      { label: "Midnight - 5:00 AM", score: 1 }, // Approximately for Definitely Evening
      { label: "5:00 AM - 10:00 AM", score: 5 },
      { label: "8:00 AM - 1:00 PM", score: 4 },
      { label: "10:00 AM - 3:00 PM", score: 3 },
      { label: "2:00 PM - 7:00 PM", score: 2 }
    ]
  },
  {
    id: "Q18",
    question: "At what time of the day do you think that you reach your \"feeling best\" peak?",
    options: [
      { label: "5:00 AM - 8:00 AM", score: 5 },
      { label: "8:00 AM - 10:00 AM", score: 4 },
      { label: "10:00 AM - 5:00 PM", score: 3 },
      { label: "5:00 PM - 10:00 PM", score: 2 },
      { label: "10:00 PM - 5:00 AM", score: 1 }
    ]
  },
  {
    id: "Q19",
    question: "One hears about \"morning\" and \"evening\" types of people. Which ONE of these types do you consider yourself to be?",
    options: [
      { label: "Definitely a \"morning\" type", score: 6 },
      { label: "Rather more a \"morning\" than an \"evening\" type", score: 4 },
      { label: "Rather more an \"evening\" than a \"morning\" type", score: 2 },
      { label: "Definitely an \"evening\" type", score: 0 }
    ]
  }
];
