# Approved OSI lecture timeline

Use this as an editing reference. Frame numbers are zero-based at 24 fps. Each end frame is exclusive. These intervals follow the rendered narration beats.

Opening runs from frame 0 through frame 53. The StackUnfold lockup appears at upper left and the topic title comes in below it. At right, the device cover lifts to show internal symbols and the orange pulse crosses them. The first narration starts at frame 54.
Closing runs from frame 8777 through frame 8842. The technical motif returns and gives way to the centered lockup and “See what happens under the hood.” The last sound resolves inside the shot.

The [compiled storyboard](RENDER-TIMELINE.json) retains the exact shot triggers, step highlights, scene inputs, and measured timing. [Sound cue times](AUDIO-CUES.csv) are in release frames.

## A photo on its way

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 00:02.250 | 54–214 | desk / Overview | Tap Send on the phone with a cursor | You tap Send in WhatsApp, and a moment later your friend sees the photo. What did the network actually have to do? |
| 00:08.917 | 214–420 | road / Overview | animate the upload and the separate download on the route | Your phone uploads an encrypted copy to the service. Then your friend's phone downloads it. Let's follow one small piece of that photo. |

## The seven OSI layers

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 00:17.500 | 420–633 | map / Overview | Show sender stack and downward flow | The OSI model divides the work into seven jobs. On your phone, the photo goes down through those jobs as it gets ready to travel. |
| 00:26.375 | 633–702 | map / Overview | trace the middle trip | Then it crosses the network, one hop at a time. |
| 00:29.250 | 702–817 | map / Overview | show recipient stack and upward flow | On your friend's phone, the process goes back up until the app can show the photo. |

## 7 - Application

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 00:34.042 | 817–943 | tap / layer-7 | Cursor selects Send in the chat | When you tap Send, WhatsApp already knows which photo you picked and who you're sending it to. |
| 00:39.292 | 943–1124 | chat / layer-7 | give the request its photo and chat labels | That's the application layer's job. It turns the tap into a request. Underneath, the network just has bytes to carry. |
| 00:46.833 | 1124–1369 | chat / layer-7 | keep the request fields at the endpoint | In our example, the app's request identifies the photo and the chat. Those are meaningful to the app. A router can forward the data without knowing either one. |

## 6 - Presentation

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 00:57.042 | 1369–1582 | format / layer-6 | Place the visible pixel image alongside JPEG bytes | A screen shows pixels. To send the picture, the app needs a format it can store and read as bytes. In this example, that's JPEG. |
| 01:05.917 | 1582–1648 | format / layer-6 | let the decoder read the shared byte format | A decoder follows the rules of that format. |
| 01:08.667 | 1648–1813 | format / layer-6 | reconstruct the pixels | That's how it can turn the bytes back into pixels. The presentation layer is about how the data is represented. |
| 01:15.542 | 1813–1885 | encrypt / layer-6 | Start with the photo bytes | The app also needs to protect what's in the photo. |
| 01:18.542 | 1885–1941 | encrypt / layer-6 | change the bytes to the locked representation | So the sending phone encrypts those bytes. |
| 01:20.875 | 1941–2055 | encrypt / layer-6 | show the service holding the locked payload | The service can carry the encrypted copy without being able to see the picture. |

## 5 - Session

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 01:25.625 | 2055–2270 | session / layer-5 | Record the checkpoint at part two | Now imagine this exchange can resume if it gets interrupted. In this simplified example, both apps remember that part two made it through. |
| 01:34.583 | 2270–2377 | session / layer-5 | leave the checkpoint visible when the connection drops | Then the connection drops. Both sides still remember where they left off. |
| 01:39.042 | 2377–2547 | session / layer-5 | resume at part three | When they reconnect, they can pick up at part three. Keeping track of the exchange like that is the session layer's job. |
| 01:46.125 | 2547–2718 | session / layer-5 | connect the remembered checkpoint to a transfer ID | In a real app, this checkpoint could be stored against a transfer ID. That detail belongs to the app's design. |
| 01:53.250 | 2718–2829 | roles / layer-5 | Compare the bytes and their format | So we had two different problems. How do I read these bytes? That's the format. |
| 01:57.875 | 2829–2975 | roles / layer-5 | compare the transfer and its saved progress | Where did we leave off? That's the exchange. Real apps can handle both, but they're two different jobs. |

## 4 - Transport

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 02:03.958 | 2975–3216 | pack / layer-4 | Wrap a range of encrypted bytes with the TCP header | Back to the photo. In this simplified upload, the transport layer uses TCP. It takes a range of those encrypted bytes and puts them in a segment. |
| 02:14.000 | 3216–3365 | pack / layer-4 | reveal the connection fields and relative sequence | The extra information tells the receiver which connection they're on and where they fit in the byte stream. |
| 02:20.208 | 3365–3761 | pack / layer-4 | show the port values and byte positions 0–499 | Here, the source port identifies the phone's side of this connection, and the destination port is four four three. The relative sequence number is zero in our diagram, so these five hundred payload bytes cover positions zero through four ninety-nine. |
| 02:36.708 | 3761–3817 | reliability / layer-4 | Deliver the first range | Say the first batch of bytes makes it through. |
| 02:39.042 | 3817–3869 | reliability / layer-4 | mark the second range missing | The next batch gets lost on the way. |
| 02:41.208 | 3869–3950 | reliability / layer-4 | show the later range downstream of the gap | A later batch arrives, but the receiver still has a gap. |
| 02:44.583 | 3950–4092 | reliability / layer-4 | leave the cumulative acknowledgment at 500 | So it tells the sender, I'm still waiting for byte five hundred. That's what the acknowledgment means. |
| 02:50.500 | 4092–4192 | reliability / layer-4 | Show the timeout and resend the missing range | When the retry timer runs out, the sender resends the missing range. |
| 02:54.667 | 4192–4306 | reliability / layer-4 | clear the gap and advance the ACK | Now the bytes are in order. The receiver can acknowledge the next byte it expects. |
| 02:59.417 | 4306–4395 | retryContrast / layer-4 | isolate the TCP retry on the same connection | That's TCP recovering lost bytes on this connection. |
| 03:03.125 | 4395–4537 | retryContrast / layer-5 | switch the rail to Session for the reconnect comparison | The earlier checkpoint was about which part of the exchange to resume, even after reconnecting. |

## 3 - Network

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 03:09.042 | 4537–4690 | pack / layer-3 | Wrap the TCP segment in an IP packet | The phone puts the TCP segment inside an IP packet. Now we have somewhere to send it. |
| 03:15.417 | 4690–4845 | pack / layer-3 | point out the service destination | The destination address is the service's. Routers use that address to work out where to forward the packet. |
| 03:21.875 | 4845–5117 | pack / layer-3 | separate endpoint IP addresses from TCP ports | Notice how we now have two kinds of addresses. The IP addresses identify where the packet goes. The TCP ports tell the endpoints which connection the bytes are for. |

## 2 - Data Link

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 03:33.208 | 5117–5279 | pack / layer-2 | Add a frame for the first local hop | But the phone's first stop is just the home router. So it adds one more wrapper, the frame for this local link. |
| 03:39.958 | 5279–5402 | pack / layer-2 | show both the frame destination and the packet destination together | The frame says who gets it on this hop. The packet inside says where it's going overall. |
| 03:45.083 | 5402–5691 | pack / layer-2 | point to the router as local recipient while retaining the service IP | The radio on this hop needs a local recipient. In this simplified frame view, the router's hardware address is the receiver. The service's IP address stays inside the packet. |

## 1 - Physical

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 03:57.125 | 5691–5857 | media / layer-1 | Show the electrical signal on copper | To leave the phone, the bits have to become something that can travel. On copper, that can be an electrical signal. |
| 04:04.042 | 5857–5895 | media / layer-1 | switch the medium to fiber and show light | On fiber, it's light. |
| 04:05.625 | 5895–6075 | media / layer-1 | show radio as the Wi-Fi medium | On Wi-Fi, it's radio. Turning bits into signals, and signals back into bits, is the physical layer's job. |
| 04:13.125 | 6075–6229 | signal / layer-1 | Map the sample byte to eight bits and a teaching waveform | This time the first hop is Wi-Fi, so the phone's hardware encodes the frame's bits into a radio signal. |
| 04:19.542 | 6229–6368 | road / layer-1 | carry the radio transmission to the router | The signal travels through the air to the home router. The router reads it and recovers the bits. |

## Across the network

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 04:25.333 | 6368–6474 | pack / layer-2 | Remove the incoming frame at the router | At the router, that first local frame has done its job. It comes off. |
| 04:29.750 | 6474–6586 | pack / layer-3 | highlight the network-layer forwarding decision | The router reads the packet's destination IP and chooses the next hop. |
| 04:34.417 | 6586–6792 | pack / layer-3 | show TTL going from 64 to 63 | The destination stays the same. One IP field does change. The router reduces the time to live from sixty-four to sixty-three. |
| 04:43.000 | 6792–6887 | pack / layer-2 | highlight Data Link as a new local frame is added | Then it puts the packet in a new frame, addressed for that next hop. |
| 04:46.958 | 6887–6987 | road / layer-2 | send onward while keeping the service IP as destination | The local address changed. The packet is still headed for the service. |
| 04:51.125 | 6987–7092 | pack / layer-7 | Open delivery wrappers at the service | At the far end, the service removes the wrappers it needed for delivery. |
| 04:55.500 | 7092–7141 | pack / layer-7 | keep the payload locked | What it has left is still encrypted. |
| 04:57.542 | 7141–7241 | road / layer-7 | move the story to the download request | The upload is complete. Your friend's phone can now ask for the copy. |
| 05:01.708 | 7241–7321 | road / layer-7 | Trace a new request from the recipient to the service | Your friend's phone sends its own request to the service. |
| 05:05.042 | 7321–7479 | road / layer-7 | reverse direction for the encrypted reply | The service replies with the encrypted copy. Let's follow a piece of that reply into your friend's phone. |

## Back up on your friend’s phone

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 05:11.625 | 7479–7553 | signal / layer-1 | Show the destination reading the signal | On the receiving end, the hardware reads the signal. |
| 05:14.708 | 7553–7601 | pack / layer-1 | show the recovered bits at the phone | That gives the phone its bits back. |
| 05:16.708 | 7601–7703 | pack / layer-2 | Remove the local frame and reveal the IP packet | The phone removes the local frame and takes out the IP packet. |
| 05:20.958 | 7703–7842 | pack / layer-3 | Remove the IP wrapper and hand up the TCP segment | The IP header has done its job, too. The phone can pass along the segment it was carrying. |
| 05:26.750 | 7842–7903 | pack / layer-4 | Show the bytes ordered at the receiver | TCP puts the bytes back in order. |
| 05:29.292 | 7903–8055 | pack / layer-4 | inspect the separate download connection and port pair | This download uses its own connection, so its ports and sequence numbers are separate from the upload. |
| 05:35.625 | 8055–8207 | session / layer-5 | Associate received bytes with the active photo transfer | The app fits those bytes into the exchange that's already in progress, so it knows which photo they belong to. |
| 05:41.958 | 8207–8248 | encrypt / layer-6 | Decrypt the payload | It decrypts the photo bytes. |
| 05:43.667 | 8248–8344 | format / layer-6 | decode the JPEG bytes back to pixels | Then it reads the JPEG data and turns it back into pixels. |
| 05:47.667 | 8344–8401 | arrive / layer-7 | Reveal the received photo in the chat | And there it is, in your friend's chat. |

## One picture, seven jobs

| Time | Start–end frame | Shot / rail | What to show | Approved narration |
|---|---|---|---|---|
| 05:50.042 | 8401–8582 | recap / Overview | Show the sender preparing and wrapping the photo | Here's the whole trip in one picture. Your phone prepares the photo and wraps it with the information needed for delivery. |
| 05:57.583 | 8582–8669 | recap / Overview | trace the hop-by-hop handoff | Across the network, each hop uses its own local frame. |
| 06:01.208 | 8669–8722 | recap / Overview | show the receiver opening the wrappers | Your friend's phone opens the wrappers. |
| 06:03.417 | 8722–8777 | arrive / Overview | end on the photo in the chat | And the app can show the photo you sent. |
