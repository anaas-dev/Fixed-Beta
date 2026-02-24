// Use placeholder for default poster
const defaultPoster = "https://images.unsplash.com/photo-1649920442906-3c8ef428fb6e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlZHVjYXRpb24lMjB2aWRlbyUyMHRodW1ibmFpbCUyMHRlYWNoZXIlMjBjbGFzc3Jvb218ZW58MXx8fHwxNzcwMjIzOTkzfDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral";

export const getVideoThumbnail = (topic: string = "") => {
    const t = topic.toLowerCase();
    if (t.includes('medic') || t.includes('health') || t.includes('doctor') || t.includes('infect') || t.includes('bio') || t.includes('anat')) return "https://images.unsplash.com/photo-1606619353143-8e11b4bdf76b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZWRpY2FsJTIwaW5mZWN0aW9uJTIwaW1tdW5vZGVmaWNpZW5jeXxlbnwxfHx8fDE3NzAzOTA1MDN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral";
    if (t.includes('tech') || t.includes('code') || t.includes('programm') || t.includes('comput') || t.includes('data')) return "https://images.unsplash.com/photo-1635775017492-1eb935a082a4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0ZWNobm9sb2d5JTIwY29kaW5nJTIwY29tcHV0ZXJ8ZW58MXx8fHwxNzcwMzkwNTE0fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral";
    if (t.includes('business') || t.includes('manage') || t.includes('financ') || t.includes('econ') || t.includes('market')) return "https://images.unsplash.com/photo-1606836591695-4d58a73eba1e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxidXNpbmVzcyUyMG1lZXRpbmclMjBvZmZpY2V8ZW58MXx8fHwxNzcwMjk5MDk5fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral";
    if (t.includes('art') || t.includes('design') || t.includes('creat') || t.includes('draw') || t.includes('paint')) return "https://images.unsplash.com/photo-1725819242793-e83d3e08d439?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhcnQlMjBwYWludGluZyUyMGNyZWF0aXZlfGVufDF8fHx8MTc3MDMyOTY2N3ww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral";
    
    // Default
    return defaultPoster;
};
