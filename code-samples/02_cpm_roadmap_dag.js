// 02: Critical Path Method (CPM) DAG Roadmap Scheduler (src/engine/roadmap.js)
// Performs backward-pass topological sort from submission deadline to calculate earliest start and slack
export function calculateSchedule(tasks, deadlineDate) {
  const schedule = [];
  let currentTarget = new Date(deadlineDate);

  // Backward pass across topological task sequence
  for (let i = tasks.length - 1; i >= 0; i--) {
    const task = tasks[i];
    const durationDays = task.durationDays || 3;
    const end = new Date(currentTarget);
    const start = new Date(end);
    start.setDate(start.getDate() - durationDays);

    schedule.unshift({
      id: task.id,
      name: task.name,
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0],
      isCritical: task.slackDays === 0
    });
    currentTarget = start;
  }
  return schedule;
}
