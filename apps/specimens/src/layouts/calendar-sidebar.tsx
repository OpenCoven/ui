import {
  AppFrame,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameScroll,
  FrameToggle,
  NavTree,
  type NavTreeGroup,
} from "@opencoven/ui";
import { useId, useState } from "react";

import { type LayoutProps, Words } from "./sample";

const month = { year: 2027, index: 0, name: "January 2027" };
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const busy = new Set([4, 6, 13, 14, 21, 28]);

const calendars: NavTreeGroup[] = [
  {
    id: "calendars",
    label: "Calendars",
    items: [
      { id: "all", label: "Everything", badge: "9" },
      { id: "reviews", label: "Reviews", badge: "3" },
      { id: "releases", label: "Releases", badge: "2" },
    ],
  },
];

const events = [
  { at: 9, length: 1, title: "Morning review", who: "Nova" },
  { at: 11, length: 2, title: "Colour tokens", who: "Lucian" },
  { at: 14, length: 1, title: "Changelog read-through", who: "Charm" },
];

/** One choice of day. Arrow keys move through it, as in any radio group. */
function Month({
  day,
  onDayChange,
}: {
  day: number;
  onDayChange: (day: number) => void;
}) {
  const name = useId();
  const days = new Date(month.year, month.index + 1, 0).getDate();
  const offset = (new Date(month.year, month.index, 1).getDay() + 6) % 7;
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 px-1 font-medium">{month.name}</legend>
      <div className="grid grid-cols-7 text-center text-xs">
        {weekdays.map((weekday) => (
          <span
            key={weekday}
            aria-hidden="true"
            className="py-1 text-[0.6875rem] text-muted-foreground"
          >
            {weekday.slice(0, 2)}
          </span>
        ))}
        {Array.from({ length: days }, (_, index) => index + 1).map((date) => (
          <label
            key={date}
            style={date === 1 ? { gridColumnStart: offset + 1 } : undefined}
            className="numeric relative grid h-[2.8em] min-w-0 cursor-pointer place-items-center rounded-full hover:bg-foreground/6 has-checked:bg-presence has-checked:text-presence-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-card forced-colors:has-checked:outline-2"
          >
            <input
              type="radio"
              name={name}
              value={date}
              checked={day === date}
              onChange={() => onDayChange(date)}
              aria-label={`${date} ${month.name}${busy.has(date) ? ", has events" : ""}`}
              className="absolute inset-0 m-0 cursor-pointer appearance-none rounded-full outline-hidden"
            />
            {date}
            {busy.has(date) ? (
              <span
                aria-hidden="true"
                className="absolute bottom-1 size-1 rounded-full bg-current opacity-70"
              />
            ) : null}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CalendarSidebarLayout({ loading, ...frame }: LayoutProps) {
  const [day, setDay] = useState(13);
  const [calendar, setCalendar] = useState("all");
  const weekday =
    weekdays[(new Date(month.year, month.index, day).getDay() + 6) % 7];
  return (
    <AppFrame {...frame}>
      <FrameBody>
        <FramePanel id="calendar" label="Calendar" defaultWidth={260}>
          <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto p-3">
            <Month day={day} onDayChange={setDay} />
            <NavTree
              label="Calendars"
              groups={calendars}
              current={calendar}
              onSelect={setCalendar}
              loading={loading}
            />
          </div>
        </FramePanel>
        <FrameMain>
          <FrameBar>
            <FrameToggle panel="calendar" label="Calendar" />
            <span className="truncate font-medium">
              {weekday} {day} {month.name}
            </span>
          </FrameBar>
          <FrameScroll label="Day">
            <ol className="m-0 list-none p-0">
              {Array.from({ length: 10 }, (_, index) => index + 8).map(
                (hour) => {
                  const event = busy.has(day)
                    ? events.find((item) => item.at === hour)
                    : undefined;
                  return (
                    <li
                      key={hour}
                      className="relative flex h-14 gap-3 border-b border-border px-3"
                    >
                      <span className="numeric w-10 flex-none pt-1.5 text-xs text-muted-foreground">
                        {String(hour).padStart(2, "0")}:00
                      </span>
                      {event ? (
                        <span
                          className="absolute start-16 end-3 top-1 z-1 grid content-start gap-0.5 overflow-hidden rounded-[var(--radius-2)] border border-border bg-card px-3 py-1.5"
                          style={{ height: `${event.length * 3.5 - 0.5}rem` }}
                        >
                          <span className="flex min-h-5 items-center font-medium">
                            <Words loading={loading} width="9rem">
                              {event.title}
                            </Words>
                          </span>
                          <span className="text-xs text-muted-foreground">
                            <Words loading={loading} width="3rem">
                              {event.who}
                            </Words>
                          </span>
                        </span>
                      ) : null}
                    </li>
                  );
                },
              )}
            </ol>
          </FrameScroll>
        </FrameMain>
      </FrameBody>
    </AppFrame>
  );
}
