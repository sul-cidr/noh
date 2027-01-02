/* eslint-disable jsx-a11y/media-has-caption */
import React, { Component } from "react";
import PropTypes from "prop-types";
import { connect } from "react-redux";
import { setCurrentTime } from "../actionCreators";

const MasterVideoOrigin = "MasterVideo";

// How long the caption bar stays visible after the page loads (ms).
const CAPTION_INTRO_MS = 4000;

// How long the caption bar stays after the mouse stops moving (ms).
const CAPTION_IDLE_MS = 2500;

// Caption tracks shown as their own short buttons; any other track
// goes into the "+" menu.
const SHORT_LABELS = { English: "Eng", Japanese: "日本" };

// The "off" and "more" icons are the same drawing; "more" is the "off"
// cross turned 45 degrees, so the two match exactly in size and weight.
const CrossIcon = ({ rotate }) => (
  <svg
    className="caption-buttons__icon"
    viewBox="0 0 12 12"
    aria-hidden="true"
    focusable="false"
  >
    <g transform={rotate ? "rotate(45 6 6)" : undefined}>
      <line x1="2.5" y1="2.5" x2="9.5" y2="9.5" />
      <line x1="9.5" y1="2.5" x2="2.5" y2="9.5" />
    </g>
  </svg>
);

CrossIcon.propTypes = { rotate: PropTypes.bool };
CrossIcon.defaultProps = { rotate: false };

class MasterVideo extends Component {
  constructor(props) {
    super(props);

    this.video = null;
    this.state = { activeTrack: null, introVisible: true, menuOpen: false };
    this.introTimer = null;
    this.mouseOverBar = false;
    this.syncActiveTrack = this.syncActiveTrack.bind(this);
  }

  componentDidMount() {
    this.forceUpdate();
    // Show the caption bar briefly when the page loads, then let it fade;
    // it comes back whenever the mouse is over the video.
    this.introTimer = setTimeout(
      () => this.setState({ introVisible: false }),
      CAPTION_INTRO_MS
    );
    if (this.hasTrackEvents()) {
      this.video.textTracks.addEventListener("change", this.syncActiveTrack);
    }
  }

  componentDidUpdate() {
    if (
      this.props.currentTimeOrigin !== MasterVideoOrigin &&
      this.video.currentTime !== this.props.currentTime
    ) {
      this.video.currentTime = this.props.currentTime;
    }
  }

  componentWillUnmount() {
    clearTimeout(this.introTimer);
    if (this.hasTrackEvents()) {
      this.video.textTracks.removeEventListener("change", this.syncActiveTrack);
    }
  }

  hasTrackEvents() {
    return !!(
      this.video &&
      this.video.textTracks &&
      typeof this.video.textTracks.addEventListener === "function"
    );
  }

  // Keep the buttons in step when captions are changed from the
  // browser's own menu.
  syncActiveTrack() {
    let active = null;
    Array.from(this.video.textTracks).forEach((t) => {
      if (t.mode === "showing") active = t.label;
    });
    if (active !== this.state.activeTrack) {
      this.setState({ activeTrack: active });
    }
  }

  selectTrack(label) {
    if (!this.video || !this.video.textTracks) return;
    Array.from(this.video.textTracks).forEach((t) => {
      // eslint-disable-next-line no-param-reassign
      t.mode = t.label === label ? "showing" : "disabled";
    });
    this.setState({ activeTrack: label });
  }

  // Show the caption bar, then hide it again after `delay` ms unless the
  // mouse is resting on the bar itself or its menu is open.
  showCaptionsBriefly(delay = CAPTION_INTRO_MS) {
    clearTimeout(this.introTimer);
    if (!this.state.introVisible) this.setState({ introVisible: true });
    this.introTimer = setTimeout(() => {
      if (this.mouseOverBar || this.state.menuOpen) return;
      this.setState({ introVisible: false });
    }, delay);
  }

  hideCaptions() {
    clearTimeout(this.introTimer);
    this.mouseOverBar = false;
    this.setState({ introVisible: false, menuOpen: false });
  }

  createCaptionButtons() {
    if (!this.props.tracks.length) return null;
    const labels = this.props.tracks.map((track) => track.label);
    const { activeTrack, introVisible, menuOpen } = this.state;
    const main = [
      { label: null, text: <CrossIcon />, title: "Captions off", icon: true }
    ];
    Object.keys(SHORT_LABELS).forEach((label) => {
      if (labels.includes(label)) {
        main.push({ label, text: SHORT_LABELS[label], title: label });
      }
    });
    const more = labels.filter((label) => !SHORT_LABELS[label]);
    const moreActive = more.includes(activeTrack);
    const buttonClass = (active) =>
      `caption-buttons__button${active ? " caption-buttons__button--active" : ""}`;
    return (
      <div
        className={`caption-buttons${
          introVisible || menuOpen ? " caption-buttons--visible" : ""
        }`}
        role="group"
        aria-label="Captions"
        onMouseEnter={() => {
          this.mouseOverBar = true;
        }}
        onMouseLeave={() => {
          this.mouseOverBar = false;
          this.setState({ menuOpen: false });
          this.showCaptionsBriefly(CAPTION_IDLE_MS);
        }}
      >
        <span className="caption-buttons__title" aria-hidden="true">
          Captions:
        </span>
        {main.map((option) => (
          <button
            key={option.title}
            type="button"
            title={option.title}
            aria-label={option.title}
            className={`${buttonClass(activeTrack === option.label)} ${
              option.icon
                ? "caption-buttons__button--icon"
                : "caption-buttons__button--language"
            }`}
            aria-pressed={activeTrack === option.label}
            onClick={() => this.selectTrack(option.label)}
          >
            {option.text}
          </button>
        ))}
        {more.length > 0 && (
          <span className="caption-buttons__more">
            <button
              type="button"
              title="More caption options"
              aria-label="More caption options"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              className={`${buttonClass(moreActive)} caption-buttons__button--icon`}
              onClick={() => this.setState({ menuOpen: !menuOpen })}
            >
              <CrossIcon rotate />
            </button>
            {menuOpen && (
              <span className="caption-buttons__menu" role="menu">
                {more.map((label) => (
                  <button
                    key={label}
                    type="button"
                    role="menuitemradio"
                    aria-checked={activeTrack === label}
                    className={`caption-buttons__menu-item${
                      activeTrack === label
                        ? " caption-buttons__menu-item--active"
                        : ""
                    }`}
                    onClick={() => {
                      this.selectTrack(label);
                      this.setState({ menuOpen: false });
                    }}
                  >
                    {label}
                  </button>
                ))}
              </span>
            )}
          </span>
        )}
      </div>
    );
  }

  createTracks() {
    return this.props.tracks.map((track) => (
      <track
        key={track.label}
        label={track.label}
        kind={track.kind}
        srcLang={track.lang}
        src={track.url}
      />
    ));
  }

  render() {
    const tracks = this.createTracks();
    return (
      <div
        className="master-video"
        onMouseMove={() => this.showCaptionsBriefly(CAPTION_IDLE_MS)}
        onMouseLeave={() => this.hideCaptions()}
        onTouchStart={() => this.showCaptionsBriefly()}
      >
        <video
          id="player"
          ref={(video) => {
            this.video = video;
          }}
          controls
          controlsList="nodownload"
          onTimeUpdate={(event) => this.props.updateCurrentTime(event)}
          onSeeking={(event) => {
            this.video.classList.add("video-seeking");
            this.props.updateCurrentTime(event);
          }}
          onSeeked={() => this.video.classList.remove("video-seeking")}
        >
          <source src={this.props.videoUrl} type="video/mp4" />
          {tracks}
        </video>
        {this.createCaptionButtons()}
      </div>
    );
  }
}

MasterVideo.propTypes = {
  currentTime: PropTypes.number,
  currentTimeOrigin: PropTypes.string,
  videoUrl: PropTypes.string,
  updateCurrentTime: PropTypes.func,
  tracks: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string,
      kind: PropTypes.string,
      lang: PropTypes.string,
      url: PropTypes.string
    })
  )
};

MasterVideo.defaultProps = {
  currentTime: 0,
  currentTimeOrigin: "",
  videoUrl: "",
  updateCurrentTime: null,
  tracks: []
};

const mapStateToProps = (state) => ({
  currentTime: state.currentTime.time,
  currentTimeOrigin: state.currentTime.origin
});

export const mapDispatchToProps = (dispatch) => ({
  updateCurrentTime: (event) => {
    dispatch(
      setCurrentTime({
        time: event.target.currentTime,
        origin: MasterVideoOrigin
      })
    );
  }
});

export const Unwrapped = MasterVideo;
export default connect(mapStateToProps, mapDispatchToProps)(MasterVideo);
