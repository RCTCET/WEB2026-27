import { useState, useEffect } from 'react';
import SEO from '../Components/SEO';
import AdminShell from '../Components/Admin/AdminShell';
import { useAdminAuth } from '../context/AdminAuthContext';
import { X, ArrowUpRight } from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL;

function AttendanceAdmin() {
  const { getToken } = useAdminAuth();

  // Event States
  const [event, setEvent] = useState('');
  const [eventSearch, setEventSearch] = useState('');
  const [allEvents, setAllEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [showEventDropdown, setShowEventDropdown] = useState(false);

  // Attendee Form States
  const [name, setName] = useState('');
  const [type, setType] = useState('Home Member');
  const [otherClub, setOtherClub] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');

  // Bulk Selected Attendees
  const [selectedAttendees, setSelectedAttendees] = useState([]);

  // Member Data
  const [homeMembers, setHomeMembers] = useState([]);
  const [ambassadorials, setAmbassadorials] = useState([]);
  const [nonRotaractors, setNonRotaractors] = useState([]);

  // Search States
  const [filteredMembers, setFilteredMembers] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [fetchingMembers, setFetchingMembers] = useState(false);

  // Fetch members & events on mount
  useEffect(() => {
    const fetchMembers = async () => {
      setFetchingMembers(true);
      try {
        const token = await getToken();
        if (!token) throw new Error("Not authenticated");

        const response = await fetch(`${BACKEND_URL}/api/attendance/members`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        if (data.status === 'success') {
          if (data.activeEvent) {
            setEvent(data.activeEvent);
            setEventSearch(data.activeEvent);
          }
          setAllEvents(data.allEvents || []);
          setHomeMembers(data.homeMembers || []);
          setAmbassadorials(data.ambassadorials || []);
          setNonRotaractors(data.nonRotaractors || []);
        }
      } catch (err) {
        console.error("Failed to fetch members:", err);
      } finally {
        setFetchingMembers(false);
      }
    };
    fetchMembers();
  }, [getToken]);

  // --- Event Handlers ---
  const handleEventChange = (e) => {
    const val = e.target.value;
    setEventSearch(val);
    setEvent(val); // Keep them in sync in case they want a custom event name
    if (val.trim() === '') {
      setFilteredEvents([]);
      setShowEventDropdown(false);
    } else {
      const filtered = allEvents.filter(ev => ev.toLowerCase().includes(val.toLowerCase()));
      setFilteredEvents(filtered);
      setShowEventDropdown(true);
    }
  };

  const handleSelectEvent = (evName) => {
    setEvent(evName);
    setEventSearch(evName);
    setShowEventDropdown(false);
  };

  // --- Member Handlers ---
  const getActiveList = () => {
    if (type === 'Home Member') return homeMembers;
    if (type === 'Ambassadorial') return ambassadorials;
    if (type === 'Non Rotarator') return nonRotaractors;
    return [];
  };

  const handleNameChange = (e) => {
    const val = e.target.value;
    setName(val);

    if (val.trim() === '') {
      setFilteredMembers([]);
      setShowDropdown(false);
    } else {
      const activeList = getActiveList();
      const filtered = activeList.filter(m => m.name.toLowerCase().includes(val.toLowerCase()));
      setFilteredMembers(filtered);
      setShowDropdown(true);
    }
  };

  const addAttendeeToList = (attendeeObj) => {
    // Prevent duplicates in the current session
    if (selectedAttendees.some(a => a.name.toLowerCase() === attendeeObj.name.toLowerCase())) {
      setMessage({ type: 'error', text: 'This person is already in your selected list!' });
      return;
    }
    setSelectedAttendees([...selectedAttendees, attendeeObj]);

    // Reset fields for the next person
    setName('');
    setOtherClub('');
    setPhoneNumber('');
    setEmail('');
    setShowDropdown(false);
    setMessage({ type: '', text: '' });
  };

  const handleSelectMember = (memberObj) => {
    const attendeeObj = {
      name: memberObj.name,
      type: type,
      email: memberObj.email || email,
      number: memberObj.number || phoneNumber,
      otherClub: memberObj.club || memberObj.college || otherClub,
      department: memberObj.department || memberObj.branch || '',
      division: memberObj.division || ''
    };
    addAttendeeToList(attendeeObj);
  };

  const handleCustomEnter = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!name.trim()) return;

      const attendeeObj = {
        name: name.trim(),
        type: type,
        email: email,
        number: phoneNumber,
        otherClub: otherClub
      };
      addAttendeeToList(attendeeObj);
    }
  };

  const removeAttendee = (indexToRemove) => {
    setSelectedAttendees(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleTypeChange = (e) => {
    setType(e.target.value);
    setName('');
    setOtherClub('');
    setPhoneNumber('');
    setEmail('');
    setFilteredMembers([]);
    setShowDropdown(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!event) {
      setMessage({ type: 'error', text: 'Event Name is required.' });
      return;
    }
    if (selectedAttendees.length === 0) {
      setMessage({ type: 'error', text: 'Please add at least one attendee to the list.' });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    const payload = {
      event: event,
      attendees: selectedAttendees
    };

    try {
      const token = await getToken();
      if (!token) throw new Error("Not authenticated");

      const response = await fetch(`${BACKEND_URL}/api/attendance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.status === 'success') {
        setMessage({ type: 'success', text: `Successfully logged ${selectedAttendees.length} attendees!` });
        setSelectedAttendees([]);
      } else {
        setMessage({ type: 'error', text: result.message || 'Failed to submit.' });
      }

    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to submit. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminShell
      title="Mark Attendance"
      subtitle="Log attendees for active club events and sync records."
    >
      <SEO title="Attendance Logger" description="Confidential Attendance Portal" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

        {/* LEFT COLUMN - FORM */}
        <div className="lg:col-span-2 bg-card border border-foreground/10 dark:border-white/10 p-5 sm:p-7 rounded-xl">
          {message.text && (
            <div className={`p-3.5 rounded-lg mb-6 text-sm font-medium border ${message.type === 'success' ? 'bg-success/10 text-success border-success/25' : 'bg-danger/10 text-danger border-danger/25'}`}>
              {message.text}
            </div>
          )}

          <div className="space-y-5">
            {/* EVENT DROPDOWN (SEARCHABLE) */}
            <div className="relative flex flex-col">
              <label className="text-xs font-semibold mb-2 text-muted">Event Name</label>
              <input
                type="text"
                value={eventSearch}
                onChange={handleEventChange}
                onFocus={() => { if (allEvents.length > 0) setShowEventDropdown(true); }}
                onBlur={() => setTimeout(() => setShowEventDropdown(false), 200)}
                className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all text-sm text-foreground placeholder:text-muted/60 font-medium min-h-[44px]"
                placeholder={fetchingMembers ? "Fetching events..." : "Search or type event name..."}
              />
              {showEventDropdown && (
                <ul className="absolute z-30 w-full top-full mt-1 max-h-60 overflow-auto bg-card border border-foreground/15 dark:border-white/15 rounded-lg shadow-xl">
                  {(eventSearch ? filteredEvents : allEvents).map((evName, idx) => (
                    <li
                      key={idx}
                      onMouseDown={() => handleSelectEvent(evName)}
                      className="px-4 py-2.5 hover:bg-primary/10 cursor-pointer text-sm text-foreground font-medium transition-colors border-b border-foreground/[0.06] dark:border-white/[0.06] last:border-b-0"
                    >
                      {evName}
                    </li>
                  ))}
                  {(eventSearch && filteredEvents.length === 0) && (
                    <li className="px-4 py-2.5 text-sm text-muted italic">Use custom name: &ldquo;{eventSearch}&rdquo;</li>
                  )}
                </ul>
              )}
            </div>

            {/* ATTENDEE TYPE */}
            <div className="flex flex-col">
              <label className="text-xs font-semibold mb-2 text-muted">Attendee Type</label>
              <select
                value={type}
                onChange={handleTypeChange}
                className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all text-sm text-foreground font-medium min-h-[44px]"
              >
                <option value="Home Member">Home Member</option>
                <option value="Non Rotarator">Non Rotarator</option>
                <option value="Ambassadorial">Ambassadorial</option>
              </select>
            </div>

            {/* OTHER CLUB / COLLEGE (Conditional) */}
            {(type === 'Ambassadorial' || type === 'Non Rotarator') && (
              <div className="flex flex-col">
                <label className="text-xs font-semibold mb-2 text-muted">
                  {type === 'Ambassadorial' ? 'Club Name' : 'College Name'} <span className="text-primary">*</span>
                </label>
                <input
                  type="text"
                  value={otherClub}
                  onChange={(e) => setOtherClub(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all text-sm text-foreground placeholder:text-muted/60 font-medium min-h-[44px]"
                  placeholder={type === 'Ambassadorial' ? 'e.g. RC Wilson College' : 'e.g. TCET'}
                />
              </div>
            )}

            {/* PHONE & EMAIL (Conditional) */}
            {(type === 'Ambassadorial' || type === 'Non Rotarator') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <label className="text-xs font-semibold mb-2 text-muted">Phone Number <span className="text-primary">*</span></label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all text-sm text-foreground placeholder:text-muted/60 font-medium min-h-[44px]"
                    placeholder="10-digit number"
                  />
                </div>
                <div className="flex flex-col">
                  <label className="text-xs font-semibold mb-2 text-muted">Email <span className="text-primary">*</span></label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all text-sm text-foreground placeholder:text-muted/60 font-medium min-h-[44px]"
                    placeholder="example@gmail.com"
                  />
                </div>
              </div>
            )}

            {/* NAME (SEARCHABLE WITH ENTER TO ADD) */}
            <div className="relative flex flex-col">
              <label className="text-xs font-semibold mb-2 text-muted">
                Attendee Name
                {fetchingMembers && <span className="ml-2 text-xs text-primary font-medium animate-pulse">(Loading...)</span>}
              </label>
              <input
                type="text"
                value={name}
                onChange={handleNameChange}
                onKeyDown={handleCustomEnter}
                onFocus={() => { if (name && filteredMembers.length > 0) setShowDropdown(true) }}
                onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                className="w-full px-3.5 py-2.5 bg-background border border-foreground/15 dark:border-white/15 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all text-sm text-foreground placeholder:text-muted/60 font-medium min-h-[44px]"
                placeholder="Search name or type & press Enter..."
                autoComplete="off"
              />
              {/* DROPDOWN */}
              {showDropdown && filteredMembers.length > 0 && (
                <ul className="absolute z-30 w-full top-full mt-1 max-h-60 overflow-auto bg-card border border-foreground/15 dark:border-white/15 rounded-lg shadow-xl">
                  {filteredMembers.map((m, idx) => (
                    <li
                      key={idx}
                      onMouseDown={() => handleSelectMember(m)}
                      className="px-4 py-2.5 hover:bg-primary/10 cursor-pointer text-sm text-foreground font-medium transition-colors border-b border-foreground/[0.06] dark:border-white/[0.06] last:border-b-0"
                    >
                      {m.name} {m.department || m.division ? <span className="text-xs text-muted ml-1">({[m.department, m.division].filter(Boolean).join(' ')})</span> : (m.club || m.college ? <span className="text-xs text-muted ml-1">({m.club || m.college})</span> : '')}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || selectedAttendees.length === 0}
              className="w-full inline-flex justify-center items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold text-sm py-3 px-6 rounded-lg transition-colors disabled:opacity-50 min-h-[44px]"
            >
              <span>{loading ? "Submitting..." : `Log ${selectedAttendees.length > 0 ? selectedAttendees.length : ''} Attendance`}</span>
              {!loading && <ArrowUpRight size={16} />}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN - SELECTED ATTENDEES LIST */}
        <div className="bg-card border border-foreground/10 dark:border-white/10 p-5 sm:p-6 rounded-xl flex flex-col lg:max-h-[75vh]">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-foreground/[0.08] dark:border-white/[0.08]">
            <h2 className="text-base font-bold text-foreground">Selected List</h2>
            <span className="text-xs font-semibold text-primary tabular-nums">
              {selectedAttendees.length} added
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[320px] lg:max-h-none">
            {selectedAttendees.length === 0 ? (
              <div className="text-muted text-sm text-center py-8">
                Search and add attendees to build your list.
              </div>
            ) : (
              selectedAttendees.map((attendee, idx) => (
                <div key={idx} className="flex items-center justify-between bg-background px-3.5 py-2.5 rounded-lg border border-foreground/10 dark:border-white/10">
                  <div className="flex flex-col overflow-hidden min-w-0">
                    <span className="text-sm text-foreground font-semibold truncate">
                      {attendee.name}
                      {(attendee.department || attendee.division) && (
                        <span className="ml-1 text-muted text-xs font-normal">
                          ({[attendee.department, attendee.division].filter(Boolean).join(' ')})
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-muted truncate">{attendee.type} {attendee.otherClub && `(${attendee.otherClub})`}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttendee(idx)}
                    aria-label={`Remove ${attendee.name}`}
                    className="ml-2 p-2 min-w-[36px] min-h-[36px] flex-shrink-0 flex items-center justify-center text-muted hover:text-danger hover:bg-danger/10 transition-colors rounded-lg"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </AdminShell>
  );
}

export default AttendanceAdmin;
