export type Topic = 'array-memory' | 'ip' | 'tcp'
export type Scene = {
  title: string
  before: string
  action: string
  after: string
}
type Check = {
  question: string
  options: string[]
  feedback: string[]
  correct: number
}
type Guide = { scenes: Scene[]; check: Check }
export const guides: Record<Topic, Guide> = {
  'array-memory': {
    scenes: [
      {
        title: 'Keep scores in a row',
        before:
          'Four players took a turn. Each card shows how many points one player scored. Look at the third card.',
        action: 'Count its points',
        after:
          'The third player scored 3. An array keeps values like these in a fixed order. Each card stands for one value.',
      },
      {
        title: 'Count the moves',
        before:
          'Start at the first card. How many moves to the right will reach the third card?',
        action: 'Walk to the third card',
        after:
          'Two moves. Programmers call that distance in places the index. The first card is index 0 because you start there. The third card is index 2.',
      },
      {
        title: 'Give each score some space',
        before:
          'Imagine memory as a strip of tiny storage spaces. Each space is one byte. In this example we choose two bytes for every score.',
        action: 'Unfold the spaces',
        after:
          'Four scores fill eight bytes. Even the small score 3 gets two spaces because every value in this array has the same width.',
      },
      {
        title: 'Find the starting place',
        before:
          'Give each byte a location number. That number is its address. Our strip starts at 100. Where does the third score begin?',
        action: 'Count the skipped bytes',
        after:
          'Skip two scores of two bytes each. Four bytes are behind you. Start at 100, add 4, and the third score begins at address 104.',
      },
      {
        title: 'Read what is inside',
        before:
          'The location number is a label on the space. The stored number is what is inside it. Open the two spaces for the score 3.',
        action: 'Open the two spaces',
        after:
          'At location 104 the stored byte is 3. At 105 it is 0. This example puts the low byte first. Together they mean 3 + 0 × 256 = 3.',
      },
      {
        title: 'Decode the zeroes',
        before:
          'Developer tools often write numbers in hexadecimal, a shorter way to write groups of bits. Flip the labels and watch which things stay put.',
        action: 'Show the same numbers in hex',
        after:
          '104 and 0x68 name the same location. Inside it, 03 means three. In the next space, 00 means zero. Changing the notation moved nothing.',
      },
    ],
    check: {
      question:
        'Now each score takes three bytes. The first starts at 100. Where does the third score start?',
      options: ['102', '106', '109'],
      correct: 1,
      feedback: [
        '102 is still inside the first group of three. Count two whole groups before the third.',
        'Yes. Two earlier scores use six bytes. The third begins at 100 + 6 = 106.',
        '109 skips three whole scores. Only two come before the third.',
      ],
    },
  },
  ip: {
    scenes: [
      {
        title: 'Choose what to send',
        before:
          'A laptop wants to send the letter H to a server. The letter is the message. A computer represents it with a number.',
        action: 'Look inside the letter',
        after:
          'With ASCII, H is number 72. Eight little on/off values, called bits, can hold it as 01001000. Those eight bits make one byte.',
      },
      {
        title: 'Say who should read it',
        before:
          'The server runs several programs. In an established connection, the sending computer adds information that helps the receiver choose the right conversation.',
        action: 'Attach the program label',
        after:
          'TCP adds a header before the message. Its destination port is 8080 here. Think of it as part of the information used to find the right socket on the server.',
      },
      {
        title: 'Label the final destination',
        before:
          'The program label is inside. Now the network needs to know which computer should receive the whole thing.',
        action: 'Add the server address',
        after:
          'IP adds a second header. Its destination is the server. A packet is the IP header together with what it carries.',
      },
      {
        title: 'Reach the next stop',
        before:
          'Our server lives beyond the local network. The laptop must hand the packet to a router first.',
        action: 'Address the first hop',
        after:
          'Ethernet wraps the packet in a frame for the router. The outside names the next stop. The IP destination inside still names the server.',
      },
      {
        title: 'Change the local wrapper',
        before:
          'The router has received its frame. It consults its routes and finds the server on its outgoing link.',
        action: 'Rewrap for the next link',
        after:
          'The router removes the first frame and makes a new one addressed to the server. The IP destination stays the same here. A hop counter called TTL drops by one.',
      },
      {
        title: 'Unwrap the original letter',
        before:
          'The last frame reaches the server. The operating system can now use the labels from outside to inside.',
        action: 'Deliver H to the program',
        after:
          'Ethernet, IP and TCP each process their own information. Once earlier bytes are in order, the program can read the same H that the laptop sent.',
      },
    ],
    check: {
      question:
        'Suppose another router sits before the server. Who should be named on the next local wrapper?',
      options: ['The next router', 'The final program', 'Always the laptop'],
      correct: 0,
      feedback: [
        'Yes. The next frame addresses the next router. The inner IP destination continues to identify the server in this example.',
        'The program is identified at the transport layer. The local wrapper needs a neighbor on this link.',
        'The laptop sent the original message. This frame needs the neighbor that can carry it onward.',
      ],
    },
  },
  tcp: {
    scenes: [
      {
        title: 'Split one word',
        before:
          'A program writes the word CACTUS. Imagine sending it as three little pieces, each containing two letters.',
        action: 'Separate the pieces',
        after:
          'CA, CT and US are three pieces of one stream. The program on the other end expects to read the original letters in order.',
      },
      {
        title: 'Give letters positions',
        before:
          'If pieces take different amounts of time to arrive, the receiver needs to know where the letters belong.',
        action: 'Number the letter positions',
        after:
          'For this example the first letter starts at 101. CA covers 101 and 102. The next piece starts at 103. TCP calls the starting position a sequence number.',
      },
      {
        title: 'Read the beginning',
        before:
          'CA reaches the receiver first. Both letters are in their expected places.',
        action: 'Hand CA to the reader',
        after:
          'The reader can see CA. The receiver reports “I need 103 next.” That report is an acknowledgment, often shortened to ACK.',
      },
      {
        title: 'Find the gap',
        before:
          'The middle piece CT is lost on the way. US arrives. Can the reader safely continue past CA?',
        action: 'Try to read across the gap',
        after:
          'No. US can wait in temporary storage, called a buffer. The reader still has only CA. The next missing position is still 103.',
      },
      {
        title: 'Fill the gap',
        before:
          'The sender has not received confirmation for the missing bytes. In this example its timer expires and it sends CT again.',
        action: 'Deliver the missing piece',
        after:
          'CT fills positions 103 and 104. US was already waiting. All six letters now join up, so the reader can read CACTUS and the receiver asks for 107 next.',
      },
    ],
    check: {
      question:
        'New word: PLAN. Suppose AN arrives first. How much can the receiving program read before PL arrives?',
      options: ['AN', 'Nothing yet', 'PLAN'],
      correct: 1,
      feedback: [
        'AN has arrived, but it comes after PL. The reader starts at the beginning.',
        'Yes. AN can wait in the buffer. Receiving PL makes all four letters readable together.',
        'PLAN will become readable after the missing first piece reaches the receiver.',
      ],
    },
  },
}
export function isTopic(value: string): value is Topic {
  return Object.hasOwn(guides, value)
}
