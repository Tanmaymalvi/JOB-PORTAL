import crypto from "crypto";
import supabase from "../config/supabase.js";
import PDFDocument from "pdfkit";

// Helpers
const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// Generate PDF Certificate in Base64
const generatePDFCertificate = (userName, testTitle, score, percentage, dateString, certId) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        layout: "landscape",
        margin: 40,
      });

      const buffers = [];
      doc.on("data", (chunk) => buffers.push(chunk));
      doc.on("end", () => {
        const pdfData = Buffer.concat(buffers);
        resolve(`data:application/pdf;base64,${pdfData.toString("base64")}`);
      });

      // Background Border
      doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40)
         .lineWidth(4)
         .stroke("#0d9488"); // Teal border

      doc.rect(26, 26, doc.page.width - 52, doc.page.height - 52)
         .lineWidth(1)
         .stroke("#06b6d4"); // Cyan inner border

      // Decorative corners
      doc.fillColor("#0d9488").rect(20, 20, 15, 15).fill();
      doc.rect(doc.page.width - 35, 20, 15, 15).fill();
      doc.rect(20, doc.page.height - 35, 15, 15).fill();
      doc.rect(doc.page.width - 35, doc.page.height - 35, 15, 15).fill();

      // Logo/Branding
      doc.fillColor("#0f172a").fontSize(26).font("Helvetica-Bold").text("CareerNest", { align: "center", dy: 40 });
      doc.fontSize(10).font("Helvetica").fillColor("#64748b").text("ONLINE ASSESSMENT & CERTIFICATION", { align: "center" });

      doc.moveDown(2);

      // Certificate Title
      doc.fontSize(22).font("Times-Bold").fillColor("#0d9488").text("CERTIFICATE OF COMPLETION", { align: "center" });
      
      doc.moveDown(1.5);
      doc.fontSize(14).font("Helvetica-Oblique").fillColor("#334155").text("This is proudly presented to", { align: "center" });
      
      doc.moveDown(1);
      doc.fontSize(28).font("Helvetica-Bold").fillColor("#0f172a").text(userName, { align: "center" });
      
      doc.moveDown(1);
      doc.fontSize(14).font("Helvetica").fillColor("#334155").text(`for successfully clearing the online assessment for`, { align: "center" });
      doc.fontSize(16).font("Helvetica-Bold").fillColor("#0d9488").text(testTitle, { align: "center" });

      doc.moveDown(2);

      // Score and details
      doc.fontSize(12).font("Helvetica").fillColor("#334155").text(`Score: ${score}/20 (${percentage}%) | Status: PASSED`, { align: "center" });
      doc.fontSize(11).fillColor("#64748b").text(`Date of Issue: ${dateString}`, { align: "center" });
      doc.fontSize(11).font("Helvetica-Bold").fillColor("#0f172a").text(`Certificate ID: ${certId}`, { align: "center" });

      // Signature area
      doc.moveDown(3);
      
      const sigLineY = doc.y;
      
      // Signature lines
      doc.moveTo(100, sigLineY).lineTo(280, sigLineY).lineWidth(1).stroke("#cbd5e1");
      doc.moveTo(doc.page.width - 280, sigLineY).lineTo(doc.page.width - 100, sigLineY).lineWidth(1).stroke("#cbd5e1");

      doc.fontSize(10).font("Helvetica").fillColor("#64748b");
      doc.text("CareerNest Coordinator", 100, sigLineY + 5, { width: 180, align: "center" });
      doc.text("Authorized Signature", doc.page.width - 280, sigLineY + 5, { width: 180, align: "center" });

      // Signatures
      doc.fontSize(14).font("Times-BoldItalic").fillColor("#0f172a");
      doc.text("Rohit Bramhe", 100, sigLineY - 18, { width: 180, align: "center" });
      doc.text("CareerNest Assessment Team", doc.page.width - 280, sigLineY - 18, { width: 180, align: "center" });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

// Seed questions helper
const seedTestsAndQuestions = async () => {
  try {
    const { count: testCount, error } = await supabase
      .from("tests")
      .select("id", { count: "exact", head: true });

    if (error) throw error;
    if (testCount > 0) return;

    console.log("Seeding tests and questions into Supabase...");
    const hrTestId = crypto.randomUUID();
    const technicalTestId = crypto.randomUUID();
    const aptitudeTestId = crypto.randomUUID();

    const hrTest = {
      id: hrTestId,
      title: "HR Assessment",
      category: "hr",
      description: "Evaluate your workplace ethics, behavioral traits, leadership potential, and communication skills.",
      difficulty: "Easy",
      duration: 30,
      total_questions: 20,
      passing_marks: 12,
    };

    const technicalTest = {
      id: technicalTestId,
      title: "Technical Assessment",
      category: "technical",
      description: "Assess your programming fundamentals, database concepts, web technologies, and software engineering principles.",
      difficulty: "Medium",
      duration: 30,
      total_questions: 20,
      passing_marks: 12,
    };

    const aptitudeTest = {
      id: aptitudeTestId,
      title: "Aptitude Assessment",
      category: "aptitude",
      description: "Test your quantitative ability, logical reasoning, numerical problem-solving, and verbal reasoning skills.",
      difficulty: "Hard",
      duration: 30,
      total_questions: 20,
      passing_marks: 12,
    };

    const { error: seedTestsErr } = await supabase
      .from("tests")
      .insert([hrTest, technicalTest, aptitudeTest]);

    if (seedTestsErr) throw seedTestsErr;

    // Seed HR questions
    const hrQuestions = [
      { test_id: hrTestId, category: "hr", question: "If a coworker takes credit for your work, what should you do?", options: ["Confront them angrily in front of the team", "Ignore it and hope it does not happen again", "Discuss it privately with the coworker and seek an amicable resolution", "Complain to the CEO immediately"], correct_answer: "Discuss it privately with the coworker and seek an amicable resolution" },
      { test_id: hrTestId, category: "hr", question: "How do you handle tight deadlines and high-pressure projects?", options: ["Panic and work long hours without break", "Prioritize tasks, manage time effectively, and communicate updates", "Ask coworkers to do your work", "Submit incomplete work on time"], correct_answer: "Prioritize tasks, manage time effectively, and communicate updates" },
      { test_id: hrTestId, category: "hr", question: "What is active listening?", options: ["Hearing sounds while doing other work", "Focusing fully on the speaker, understanding, and responding thoughtfully", "Waiting for your turn to speak without listening", "Recording the conversation to listen later"], correct_answer: "Focusing fully on the speaker, understanding, and responding thoughtfully" },
      { test_id: hrTestId, category: "hr", question: "What is the best way to deliver constructive feedback to a peer?", options: ["Criticize their personality openly", "Focus on specific behaviors, actions, and suggest positive improvements", "Send an anonymous email", "Avoid giving feedback completely"], correct_answer: "Focus on specific behaviors, actions, and suggest positive improvements" },
      { test_id: hrTestId, category: "hr", question: "Why is diversity important in a workplace?", options: ["It is just a legal requirement", "It brings diverse perspectives, creativity, and better problem solving", "It makes hiring more complex", "It guarantees higher salary packages"], correct_answer: "It brings diverse perspectives, creativity, and better problem solving" },
      { test_id: hrTestId, category: "hr", question: "What is professional integrity?", options: ["Following rules only when being watched", "Doing the right thing and holding yourself to high ethical standards", "Agreeing with everything your manager says", "Using company resources for personal use"], correct_answer: "Doing the right thing and holding yourself to high ethical standards" },
      { test_id: hrTestId, category: "hr", question: "How should you respond to a customer complaint?", options: ["Defend yourself and argue", "Acknowledge the issue, apologize, and offer a swift solution", "Transfer them to another department immediately", "Ignore the message"], correct_answer: "Acknowledge the issue, apologize, and offer a swift solution" },
      { test_id: hrTestId, category: "hr", question: "What does the term 'Emotional Intelligence' mean?", options: ["Being overly emotional at work", "The ability to recognize, understand, and manage own and others' emotions", "Hiding all emotions at work", "Testing candidates using AI"], correct_answer: "The ability to recognize, understand, and manage own and others' emotions" },
      { test_id: hrTestId, category: "hr", question: "How would you handle a conflict between two team members?", options: ["Take sides and support one of them", "Encourage them to talk it out and mediate neutrally if needed", "Report both to HR for disciplinary action", "Ignore the conflict completely"], correct_answer: "Encourage them to talk it out and mediate neutrally if needed" },
      { test_id: hrTestId, category: "hr", question: "What is the primary role of a team leader?", options: ["To dictate terms and monitor hours", "To guide, support, facilitate, and empower team members", "To do all the work themselves", "To blame the team for failures"], correct_answer: "To guide, support, facilitate, and empower team members" },
      { test_id: hrTestId, category: "hr", question: "How do you stay motivated during repetitive or routine tasks?", options: ["Complain about the work constantly", "Find ways to optimize the task and focus on its contribution to the bigger picture", "Do the task slowly to pass time", "Delegate it to an intern without permission"], correct_answer: "Find ways to optimize the task and focus on its contribution to the bigger picture" },
      { test_id: hrTestId, category: "hr", question: "What is the most professional response to a critical performance review?", options: ["Get defensive and blame others", "Listen actively, request specific examples, and build an improvement plan", "Resign immediately", "Argue with your manager"], correct_answer: "Listen actively, request specific examples, and build an improvement plan" },
      { test_id: hrTestId, category: "hr", question: "What does alignment with company culture mean?", options: ["Losing your individuality", "Sharing the same core values, mission, and work practices as the organization", "Wearing the same clothes as everyone else", "Working overtime without pay"], correct_answer: "Sharing the same core values, mission, and work practices as the organization" },
      { test_id: hrTestId, category: "hr", question: "How do you handle ambiguity in a project description?", options: ["Guess what needs to be done and proceed", "Proactively seek clarification from stakeholders or team lead", "Do nothing until someone notices", "Complain about the client"], correct_answer: "Proactively seek clarification from stakeholders or team lead" },
      { test_id: hrTestId, category: "hr", question: "What is the main goal of performance appraisals?", options: ["To punish poor performers", "To evaluate progress, align goals, and foster career development", "To cut operational costs", "To rank employees from best to worst"], correct_answer: "To evaluate progress, align goals, and foster career development" },
      { test_id: hrTestId, category: "hr", question: "Why is punctuality important in professional settings?", options: ["It proves you have no personal life", "It demonstrates respect for others' time and reliability", "It is only important for remote workers", "It guarantees a promotion"], correct_answer: "It demonstrates respect for others' time and reliability" },
      { test_id: hrTestId, category: "hr", question: "What is the best way to handle work-related stress?", options: ["Keep it to yourself and suffer silently", "Practice healthy habits, manage time, and discuss workload with your lead if needed", "Quit the job instantly", "Venting on social media"], correct_answer: "Practice healthy habits, manage time, and discuss workload with your lead if needed" },
      { test_id: hrTestId, category: "hr", question: "What does 'collaboration' mean?", options: ["Working individually without talking to anyone", "Working jointly with others to achieve a common goal", "Copying someone else's project", "Letting others do your work"], correct_answer: "Working jointly with others to achieve a common goal" },
      { test_id: hrTestId, category: "hr", question: "How do you handle constructive criticism?", options: ["Accept it as personal attack", "Analyze objectively, learn from it, and improve performance", "Ignore it", "Report the person criticizing you"], correct_answer: "Analyze objectively, learn from it, and improve performance" },
      { test_id: hrTestId, category: "hr", question: "What does 'professionalism' encompass?", options: ["Just wearing formal clothes", "Skill, good judgment, respectful behavior, and ethical conduct", "Working 15 hours a day", "Having a high-paying job"], correct_answer: "Skill, good judgment, respectful behavior, and ethical conduct" },
      { test_id: hrTestId, category: "hr", question: "How should you prepare for an interview?", options: ["Do no research and wing it", "Research the company, practice coding/behavioral questions, and prepare queries", "Just read your resume once", "Memorize all answers"], correct_answer: "Research the company, practice coding/behavioral questions, and prepare queries" },
      { test_id: hrTestId, category: "hr", question: "What is the purpose of a probation period in employment?", options: ["To pay the employee less", "To assess suitability and fit for the role before permanent confirmation", "To restrict employee benefits forever", "To force the employee to work harder"], correct_answer: "To assess suitability and fit for the role before permanent confirmation" },
      { test_id: hrTestId, category: "hr", question: "What is the best practice for professional email communication?", options: ["Using casual text abbreviations", "Writing clear subject lines, concise text, and professional sign-offs", "Not checking spelling", "Sending huge attachments without context"], correct_answer: "Writing clear subject lines, concise text, and professional sign-offs" },
      { test_id: hrTestId, category: "hr", question: "How do you show initiative in your job?", options: ["Waiting for tasks to be assigned", "Identifying problems and proposing/implementing constructive solutions proactively", "Doing only what is written in the contract", "Asking your manager for guidance every hour"], correct_answer: "Identifying problems and proposing/implementing constructive solutions proactively" },
      { test_id: hrTestId, category: "hr", question: "What should you do if you notice a safety violation in the office?", options: ["Ignore it if it doesn't affect you", "Report it immediately to the safety officer or facility manager", "Take a picture and post it online", "Tell your coworkers but do nothing"], correct_answer: "Report it immediately to the safety officer or facility manager" }
    ];

    // Seed Technical questions
    const techQuestions = [
      { test_id: technicalTestId, category: "technical", question: "Which HTTP status code represents 'Unauthorized' access?", options: ["400 Bad Request", "401 Unauthorized", "403 Forbidden", "404 Not Found"], correct_answer: "401 Unauthorized" },
      { test_id: technicalTestId, category: "technical", question: "What is the main advantage of using JSON Web Tokens (JWT) for authentication?", options: ["They are stateful and require database lookup", "They are stateless, self-contained, and easily scalable", "They encrypt all database traffic automatically", "They prevent SQL injection completely"], correct_answer: "They are stateless, self-contained, and easily scalable" },
      { test_id: technicalTestId, category: "technical", question: "In React, what is the purpose of the useEffect hook?", options: ["To manage local state variables", "To perform side effects like fetching data, subscriptions, or manual DOM updates", "To memoize expensive calculations", "To force-reload the web page"], correct_answer: "To perform side effects like fetching data, subscriptions, or manual DOM updates" },
      { test_id: technicalTestId, category: "technical", question: "Which SQL clause is used to filter records after aggregation using GROUP BY?", options: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"], correct_answer: "HAVING" },
      { test_id: technicalTestId, category: "technical", question: "What is the time complexity of searching in a balanced Binary Search Tree (BST)?", options: ["O(1)", "O(N)", "O(log N)", "O(N log N)"], correct_answer: "O(log N)" },
      { test_id: technicalTestId, category: "technical", question: "Which CSS property is used to change the text color of an element?", options: ["text-color", "color", "font-color", "background-color"], correct_answer: "color" },
      { test_id: technicalTestId, category: "technical", question: "What is the primary role of a DNS (Domain Name System) server?", options: ["To encrypt web traffic", "To translate domain names (like google.com) into IP addresses", "To host website static files", "To serve backend APIs"], correct_answer: "To translate domain names (like google.com) into IP addresses" },
      { test_id: technicalTestId, category: "technical", question: "What is the purpose of git merge?", options: ["To delete a local branch", "To join two or more development histories together", "To undo the last commit", "To upload local code to GitHub"], correct_answer: "To join two or more development histories together" },
      { test_id: technicalTestId, category: "technical", question: "Which of the following database scaling techniques involves dividing data horizontally across multiple servers?", options: ["Vertical Scaling", "Replication", "Sharding", "Indexing"], correct_answer: "Sharding" },
      { test_id: technicalTestId, category: "technical", question: "What is CORS in web development?", options: ["Cross-Origin Resource Sharing", "Client-Oriented Routing System", "Cached Object Recovery Protocol", "Computer-Optimized Recovery Server"], correct_answer: "Cross-Origin Resource Sharing" },
      { test_id: technicalTestId, category: "technical", question: "What is the difference between double equals (==) and triple equals (===) in JavaScript?", options: ["No difference", "== compares only value; === compares both value and data type", "== compares data types; === compares only values", "== is for strings; === is for numbers"], correct_answer: "== compares only value; === compares both value and data type" },
      { test_id: technicalTestId, category: "technical", question: "Which keyword is used to handle exceptions in Java/JavaScript?", options: ["catch", "try", "throw", "All of the above"], correct_answer: "All of the above" },
      { test_id: technicalTestId, category: "technical", question: "What is a callback function in JavaScript?", options: ["A function passed as an argument to another function, to be executed later", "A function that calls itself recursively", "A function that runs immediately in the head section", "A function that has no return statement"], correct_answer: "A function passed as an argument to another function, to be executed later" },
      { test_id: technicalTestId, category: "technical", question: "What is the primary purpose of Redux in a React application?", options: ["To build database APIs", "To serve as a global and predictable state container", "To manage CSS animations", "To navigate between routes"], correct_answer: "To serve as a global and predictable state container" },
      { test_id: technicalTestId, category: "technical", question: "Which database model does MongoDB use?", options: ["Relational Model", "Document-oriented NoSQL Model", "Key-Value Model", "Graph Model"], correct_answer: "Document-oriented NoSQL Model" },
      { test_id: technicalTestId, category: "technical", question: "What is the purpose of an index in a database table?", options: ["To encrypt sensitive column values", "To speed up data retrieval operations", "To validate integrity constraints", "To delete old data"], correct_answer: "To speed up data retrieval operations" },
      { test_id: technicalTestId, category: "technical", question: "What does DOM stand for in web development?", options: ["Document Object Model", "Database Operating Manager", "Digital Object Media", "Distributed Origin Module"], correct_answer: "Document Object Model" },
      { test_id: technicalTestId, category: "technical", question: "Which tag is used to create a hyperlink in HTML?", options: ["<link>", "<a>", "<href>", "<route>"], correct_answer: "<a>" },
      { test_id: technicalTestId, category: "technical", question: "What is virtual DOM in React?", options: ["A complete copy of the operating system window", "A lightweight, in-memory representation of the real DOM", "A CSS styling framework", "An external routing service"], correct_answer: "A lightweight, in-memory representation of the real DOM" },
      { test_id: technicalTestId, category: "technical", question: "Which of the following is NOT a fundamental concept of OOP?", options: ["Encapsulation", "Polymorphism", "Compilation", "Inheritance"], correct_answer: "Compilation" },
      { test_id: technicalTestId, category: "technical", question: "What is the port number of the default HTTPS protocol?", options: ["80", "8080", "443", "3000"], correct_answer: "443" },
      { test_id: technicalTestId, category: "technical", question: "What does REST stand for in API design?", options: ["Representational State Transfer", "Request-Event Service Terminal", "Reactive System Template", "Remote Storage Tracker"], correct_answer: "Representational State Transfer" },
      { test_id: technicalTestId, category: "technical", question: "What is the purpose of Docker?", options: ["To compile Java programs", "To package applications into isolated, portable containers", "To serve databases globally", "To design graphics"], correct_answer: "To package applications into isolated, portable containers" },
      { test_id: technicalTestId, category: "technical", question: "Which SQL keyword is used to remove duplicates from query results?", options: ["UNIQUE", "DISTINCT", "FILTER", "REDUCE"], correct_answer: "DISTINCT" },
      { test_id: technicalTestId, category: "technical", question: "What does MVC stand for in software architecture?", options: ["Model-View-Controller", "Medium-Value-Computation", "Module-Vector-Collection", "Multiple-View-Channel"], correct_answer: "Model-View-Controller" }
    ];

    // Seed Aptitude questions
    const aptQuestions = [
      { test_id: aptitudeTestId, category: "aptitude", question: "A train running at 72 km/hr crosses a platform of length 200m in 15 seconds. What is the length of the train?", options: ["100 meters", "200 meters", "150 meters", "120 meters"], correct_answer: "100 meters" },
      { test_id: aptitudeTestId, category: "aptitude", question: "If the ratio of present ages of A and B is 3:4 and the sum of their ages is 28 years, what will be A's age after 5 years?", options: ["12 years", "17 years", "21 years", "16 years"], correct_answer: "17 years" },
      { test_id: aptitudeTestId, category: "aptitude", question: "A shopkeeper sells an item for Rs. 480 making a profit of 20%. What was the cost price of the item?", options: ["Rs. 400", "Rs. 380", "Rs. 420", "Rs. 440"], correct_answer: "Rs. 400" },
      { test_id: aptitudeTestId, category: "aptitude", question: "If 12 men can build a wall in 20 days, how many days will it take 15 men to build the same wall?", options: ["16 days", "15 days", "18 days", "24 days"], correct_answer: "16 days" },
      { test_id: aptitudeTestId, category: "aptitude", question: "Find the odd one out of the series: 3, 5, 7, 9, 11, 13", options: ["5", "9", "11", "13"], correct_answer: "9" },
      { test_id: aptitudeTestId, category: "aptitude", question: "Look at the series: 36, 34, 30, 28, 24, ... What number should come next?", options: ["22", "20", "18", "23"], correct_answer: "22" },
      { test_id: aptitudeTestId, category: "aptitude", question: "A sum of money doubles itself in 5 years at simple interest. In how many years will it become 4 times itself?", options: ["10 years", "15 years", "20 years", "12 years"], correct_answer: "15 years" },
      { test_id: aptitudeTestId, category: "aptitude", question: "Two numbers are in the ratio 2:3. If their LCM is 48, what is their HCF?", options: ["8", "6", "4", "12"], correct_answer: "8" }
    ];

    // Extra Aptitude questions to reach 25
    const extraApt = [
      { test_id: aptitudeTestId, category: "aptitude", question: "If 'PENCIL' is coded as 'QFO DJM', how will 'PAPER' be coded?", options: ["QBQFS", "QBQES", "QCPFS", "QBPES"], correct_answer: "QBQFS" },
      { test_id: aptitudeTestId, category: "aptitude", question: "A and B start a business. A invests Rs. 2000 for 6 months and B invests Rs. 1500 for 8 months. What is their profit ratio?", options: ["1:1", "4:3", "3:4", "2:3"], correct_answer: "1:1" },
      { test_id: aptitudeTestId, category: "aptitude", question: "A person covers a distance of 12 km at 4 km/hr and another 15 km at 5 km/hr. What is their average speed?", options: ["4.5 km/hr", "5 km/hr", "4.8 km/hr", "4.6 km/hr"], correct_answer: "4.5 km/hr" },
      { test_id: aptitudeTestId, category: "aptitude", question: "The average of 7 numbers is 30. If the average of first 3 is 25 and next 3 is 33, what is the last number?", options: ["36", "30", "42", "28"], correct_answer: "36" },
      { test_id: aptitudeTestId, category: "aptitude", question: "What is the probability of getting an even number on rolling a single 6-sided die?", options: ["1/2", "1/3", "2/3", "1/6"], correct_answer: "1/2" },
      { test_id: aptitudeTestId, category: "aptitude", question: "In a class of 60 students, 40% are girls. How many boys are there in the class?", options: ["36", "24", "40", "30"], correct_answer: "36" },
      { test_id: aptitudeTestId, category: "aptitude", question: "If 10% of x is equal to 20% of y, what is the ratio of x to y?", options: ["2:1", "1:2", "10:20", "20:10"], correct_answer: "2:1" },
      { test_id: aptitudeTestId, category: "aptitude", question: "A card is drawn from a pack of 52 cards. What is the probability of drawing a King?", options: ["1/13", "1/52", "4/13", "1/4"], correct_answer: "1/13" },
      { test_id: aptitudeTestId, category: "aptitude", question: "Find the simple interest on Rs. 5000 at 10% per annum for 3 years.", options: ["Rs. 1500", "Rs. 1000", "Rs. 500", "Rs. 2000"], correct_answer: "Rs. 1500" },
      { test_id: aptitudeTestId, category: "aptitude", question: "A boat goes 15 km downstream in 1 hour. If the speed of stream is 3 km/hr, what is the speed of boat in still water?", options: ["12 km/hr", "18 km/hr", "9 km/hr", "15 km/hr"], correct_answer: "12 km/hr" },
      { test_id: aptitudeTestId, category: "aptitude", question: "A can finish a work in 15 days, and B can do the same work in 10 days. How long will A and B take together?", options: ["6 days", "5 days", "7.5 days", "8 days"], correct_answer: "6 days" },
      { test_id: aptitudeTestId, category: "aptitude", question: "What is the compound interest on Rs. 1000 for 2 years at 10% interest per annum compounded annually?", options: ["Rs. 210", "Rs. 200", "Rs. 110", "Rs. 220"], correct_answer: "Rs. 210" },
      { test_id: aptitudeTestId, category: "aptitude", question: "A cube has a volume of 125 cm3. What is the total surface area of the cube?", options: ["150 cm2", "125 cm2", "100 cm2", "200 cm2"], correct_answer: "150 cm2" },
      { test_id: aptitudeTestId, category: "aptitude", question: "In a map, 2cm represents 50 km. What distance is represented by 7.5cm?", options: ["187.5 km", "150 km", "200 km", "175 km"], correct_answer: "187.5 km" },
      { test_id: aptitudeTestId, category: "aptitude", question: "The ratio of numbers of boys and girls in a school is 5:3. If there are 800 students in total, how many girls are there?", options: ["300", "500", "400", "250"], correct_answer: "300" },
      { test_id: aptitudeTestId, category: "aptitude", question: "If the cost price of 10 articles is equal to the selling price of 8 articles, what is the profit percentage?", options: ["25%", "20%", "30%", "15%"], correct_answer: "25%" },
      { test_id: aptitudeTestId, category: "aptitude", question: "What is the value of 15% of 200 + 20% of 150?", options: ["60", "30", "50", "45"], correct_answer: "60" }
    ];

    const allQ = [...hrQuestions, ...techQuestions, ...aptQuestions, ...extraApt].map((q) => ({
      id: crypto.randomUUID(),
      test_id: q.test_id,
      category: q.category,
      question: q.question,
      options: q.options,
      correct_answer: q.correct_answer,
      difficulty: q.difficulty || "Medium",
      marks: q.marks || 1,
    }));

    const { error: seedQuestionsErr } = await supabase
      .from("questions")
      .insert(allQ);

    if (seedQuestionsErr) throw seedQuestionsErr;

    console.log("✅ Seeded assessment tests and questions successfully.");
  } catch (err) {
    console.error("Failed to seed tests/questions:", err.message);
  }
};

// GET /api/tests
export const getAllTests = async (req, res) => {
  try {
    await seedTestsAndQuestions();
    const { data: tests, error } = await supabase
      .from("tests")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = tests.map((t) => ({
      _id: t.id,
      title: t.title,
      category: t.category,
      description: t.description,
      difficulty: t.difficulty,
      duration: t.duration,
      totalQuestions: t.total_questions,
      passingMarks: t.passing_marks,
      createdAt: t.created_at,
      updatedAt: t.updated_at,
    }));

    res.status(200).json({ success: true, tests: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch tests" });
  }
};

// GET /api/tests/:id
export const getTestById = async (req, res) => {
  try {
    const { data: test, error } = await supabase
      .from("tests")
      .select("*")
      .eq("id", req.params.id)
      .maybeSingle();

    if (error) throw error;
    if (!test) {
      return res.status(404).json({ success: false, message: "Test not found" });
    }

    const mapped = {
      _id: test.id,
      title: test.title,
      category: test.category,
      description: test.description,
      difficulty: test.difficulty,
      duration: test.duration,
      totalQuestions: test.total_questions,
      passingMarks: test.passing_marks,
      createdAt: test.created_at,
      updatedAt: test.updated_at,
    };

    res.status(200).json({ success: true, test: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch test" });
  }
};

// POST /api/tests/start
export const startTest = async (req, res) => {
  try {
    const { testId } = req.body;
    const { data: test, error: testErr } = await supabase
      .from("tests")
      .select("*")
      .eq("id", testId)
      .maybeSingle();

    if (testErr || !test) {
      return res.status(404).json({ success: false, message: "Test not found" });
    }

    // Fetch questions for this test
    const { data: questions, error: qErr } = await supabase
      .from("questions")
      .select("*")
      .eq("test_id", test.id);

    if (qErr) throw qErr;

    // Sample 20 random questions using JS
    const shuffledQuestions = shuffleArray(questions || []).slice(0, 20);

    const preparedQuestions = shuffledQuestions.map((q) => {
      return {
        _id: q.id,
        question: q.question,
        options: shuffleArray(q.options),
        difficulty: q.difficulty,
        marks: q.marks || 1,
      };
    });

    res.status(200).json({
      success: true,
      test: {
        _id: test.id,
        title: test.title,
        duration: test.duration,
        totalQuestions: test.total_questions,
      },
      questions: preparedQuestions,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to start test" });
  }
};

// POST /api/tests/submit
export const submitTest = async (req, res) => {
  try {
    const { testId, answers } = req.body;
    const userId = req.user.id;

    const { data: test, error: testErr } = await supabase
      .from("tests")
      .select("*")
      .eq("id", testId)
      .maybeSingle();

    if (testErr || !test) {
      return res.status(404).json({ success: false, message: "Test not found" });
    }

    const questionIds = (answers || []).map((a) => a.questionId);
    const { data: questions, error: qErr } = await supabase
      .from("questions")
      .select("*")
      .in("id", questionIds);

    if (qErr) throw qErr;

    let correctAnswers = 0;
    let wrongAnswers = 0;
    let score = 0;

    const answersMap = {};
    (answers || []).forEach((a) => {
      answersMap[a.questionId] = a.selectedAnswer;
    });

    questions.forEach((q) => {
      const selected = answersMap[q.id];
      if (selected === q.correct_answer) {
        correctAnswers++;
        score += q.marks || 1;
      } else {
        wrongAnswers++;
      }
    });

    const totalQ = test.total_questions;
    const percentage = Math.round((correctAnswers / totalQ) * 100);
    const status = percentage >= 60 ? "PASSED" : "FAILED";

    const resultId = crypto.randomUUID();
    const { data: result, error: resultErr } = await supabase
      .from("results")
      .insert({
        id: resultId,
        user_id: userId,
        test_id: testId,
        score,
        correct_answers: correctAnswers,
        wrong_answers: totalQ - correctAnswers,
        percentage,
        status,
      })
      .select()
      .single();

    if (resultErr) throw resultErr;

    let certificate = null;
    if (status === "PASSED") {
      const { data: user } = await supabase
        .from("users")
        .select("name")
        .eq("id", userId)
        .single();

      const { count: certCount } = await supabase
        .from("certificates")
        .select("id", { count: "exact", head: true });

      const certificateId = `CN-2026-${String((certCount || 0) + 1).padStart(6, "0")}`;
      const dateString = new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });

      // Generate PDF certificate as base64 data url
      const pdfBase64 = await generatePDFCertificate(
        user.name || "CareerNest Candidate",
        test.title,
        correctAnswers,
        percentage,
        dateString,
        certificateId
      );

      const certId = crypto.randomUUID();
      const { data: cert, error: certErr } = await supabase
        .from("certificates")
        .insert({
          id: certId,
          user_id: userId,
          test_id: testId,
          certificate_id: certificateId,
          score: correctAnswers,
          percentage,
          certificate_url: pdfBase64,
        })
        .select()
        .single();

      if (certErr) throw certErr;

      certificate = {
        ...cert,
        _id: cert.id,
        userId: cert.user_id,
        testId: cert.test_id,
        certificateId: cert.certificate_id,
        certificateUrl: cert.certificate_url,
        createdAt: cert.created_at,
        updatedAt: cert.updated_at,
      };
    }

    const mappedResult = {
      ...result,
      _id: result.id,
      userId: result.user_id,
      testId: result.test_id,
      correctAnswers: result.correct_answers,
      wrongAnswers: result.wrong_answers,
      createdAt: result.created_at,
      updatedAt: result.updated_at,
    };

    res.status(201).json({
      success: true,
      message: "Test submitted successfully",
      result: mappedResult,
      certificate,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Submission failed" });
  }
};

// GET /api/results/my
export const getMyResults = async (req, res) => {
  try {
    const { data: results, error } = await supabase
      .from("results")
      .select("*, testId:tests(title, category, difficulty)")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = results.map((r) => ({
      ...r,
      _id: r.id,
      userId: r.user_id,
      testId: r.testId ? { ...r.testId, _id: r.test_id } : null,
      correctAnswers: r.correct_answers,
      wrongAnswers: r.wrong_answers,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    res.status(200).json({ success: true, results: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch results" });
  }
};

// GET /api/certificates/my
export const getMyCertificates = async (req, res) => {
  try {
    const { data: certificates, error } = await supabase
      .from("certificates")
      .select("*, testId:tests(title, category, difficulty)")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = certificates.map((c) => ({
      ...c,
      _id: c.id,
      userId: c.user_id,
      testId: c.testId ? { ...c.testId, _id: c.test_id } : null,
      certificateId: c.certificate_id,
      certificateUrl: c.certificate_url,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    }));

    res.status(200).json({ success: true, certificates: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch certificates" });
  }
};

// Admin: Create Test
export const createTest = async (req, res) => {
  try {
    const { title, category, description, difficulty, duration, totalQuestions, passingMarks } = req.body;
    const id = crypto.randomUUID();

    const { data: test, error } = await supabase
      .from("tests")
      .insert({
        id,
        title,
        category,
        description,
        difficulty,
        duration,
        total_questions: totalQuestions,
        passing_marks: passingMarks,
      })
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      _id: test.id,
      title: test.title,
      category: test.category,
      description: test.description,
      difficulty: test.difficulty,
      duration: test.duration,
      totalQuestions: test.total_questions,
      passingMarks: test.passing_marks,
      createdAt: test.created_at,
      updatedAt: test.updated_at,
    };

    res.status(201).json({ success: true, test: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to create test" });
  }
};

// Admin: Update Test
export const updateTest = async (req, res) => {
  try {
    const { data: test, error } = await supabase
      .from("tests")
      .update({
        title: req.body.title,
        category: req.body.category,
        description: req.body.description,
        difficulty: req.body.difficulty,
        duration: req.body.duration,
        total_questions: req.body.totalQuestions,
        passing_marks: req.body.passingMarks,
      })
      .eq("id", req.params.id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!test) return res.status(404).json({ success: false, message: "Test not found" });

    const mapped = {
      _id: test.id,
      title: test.title,
      category: test.category,
      description: test.description,
      difficulty: test.difficulty,
      duration: test.duration,
      totalQuestions: test.total_questions,
      passingMarks: test.passing_marks,
      createdAt: test.created_at,
      updatedAt: test.updated_at,
    };

    res.status(200).json({ success: true, test: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to update test" });
  }
};

// Admin: Delete Test
export const deleteTest = async (req, res) => {
  try {
    const { data: test, error } = await supabase
      .from("tests")
      .delete()
      .eq("id", req.params.id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!test) return res.status(404).json({ success: false, message: "Test not found" });

    // Clean up questions associated with this test
    await supabase.from("questions").delete().eq("test_id", test.id);

    res.status(200).json({ success: true, message: "Test deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to delete test" });
  }
};

// Admin: Get all Questions for a Test or Category
export const getQuestionsForAdmin = async (req, res) => {
  try {
    let builder = supabase
      .from("questions")
      .select("*, testId:tests(title)")
      .order("created_at", { ascending: false });

    if (req.query.testId) {
      builder = builder.eq("test_id", req.query.testId);
    }
    if (req.query.category) {
      builder = builder.eq("category", req.query.category);
    }

    const { data: questions, error } = await builder;
    if (error) throw error;

    const mapped = questions.map((q) => ({
      _id: q.id,
      testId: q.testId,
      category: q.category,
      question: q.question,
      options: q.options,
      correctAnswer: q.correct_answer,
      difficulty: q.difficulty,
      marks: q.marks,
      createdAt: q.created_at,
      updatedAt: q.updated_at,
    }));

    res.status(200).json({ success: true, questions: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch questions" });
  }
};

// Admin: Create Question
export const createAssessmentQuestion = async (req, res) => {
  try {
    const { testId, category, question, options, correctAnswer, difficulty, marks } = req.body;
    const id = crypto.randomUUID();

    const { data: newQ, error } = await supabase
      .from("questions")
      .insert({
        id,
        test_id: testId,
        category,
        question,
        options,
        correct_answer: correctAnswer,
        difficulty,
        marks: marks || 1,
      })
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      _id: newQ.id,
      testId: newQ.test_id,
      category: newQ.category,
      question: newQ.question,
      options: newQ.options,
      correctAnswer: newQ.correct_answer,
      difficulty: newQ.difficulty,
      marks: newQ.marks,
      createdAt: newQ.created_at,
      updatedAt: newQ.updated_at,
    };

    res.status(201).json({ success: true, question: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to create question" });
  }
};

// Admin: Update Question
export const updateAssessmentQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const { testId, category, question, options, correctAnswer, difficulty, marks } = req.body;

    const update = {};
    if (testId !== undefined) update.test_id = testId;
    if (category !== undefined) update.category = category;
    if (question !== undefined) update.question = question;
    if (options !== undefined) update.options = options;
    if (correctAnswer !== undefined) update.correct_answer = correctAnswer;
    if (difficulty !== undefined) update.difficulty = difficulty;
    if (marks !== undefined) update.marks = marks;

    const { data: updated, error } = await supabase
      .from("questions")
      .update(update)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!updated) return res.status(404).json({ success: false, message: "Question not found" });

    const mapped = {
      _id: updated.id,
      testId: updated.test_id,
      category: updated.category,
      question: updated.question,
      options: updated.options,
      correctAnswer: updated.correct_answer,
      difficulty: updated.difficulty,
      marks: updated.marks,
      createdAt: updated.created_at,
      updatedAt: updated.updated_at,
    };

    res.status(200).json({ success: true, question: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to update question" });
  }
};

// Admin: Delete Question
export const deleteAssessmentQuestion = async (req, res) => {
  try {
    const { data: deleted, error } = await supabase
      .from("questions")
      .delete()
      .eq("id", req.params.id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!deleted) return res.status(404).json({ success: false, message: "Question not found" });

    res.status(200).json({ success: true, message: "Question deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Failed to delete question" });
  }
};

// Admin: Get all results
export const getAllResults = async (req, res) => {
  try {
    const { data: results, error } = await supabase
      .from("results")
      .select("*, userId:users(name, email), testId:tests(title, category)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = results.map((r) => ({
      ...r,
      _id: r.id,
      userId: r.userId ? { _id: r.user_id, name: r.userId.name, email: r.userId.email } : null,
      testId: r.testId ? { _id: r.test_id, title: r.testId.title, category: r.testId.category } : null,
      correctAnswers: r.correct_answers,
      wrongAnswers: r.wrong_answers,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    res.status(200).json({ success: true, results: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch results" });
  }
};
