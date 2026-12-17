import React, {Component, cloneElement} from 'react';
import classNames from 'classnames';
import { inject } from 'lib/Injector';
import PropTypes from 'prop-types';
import FAPickerIcon from '../components/FAPickerIcon.jsx';
import { PaginatedList } from 'react-paginated-list';
import FAPickerRemove from '../components/FAPickerRemove.jsx';
import FAPickerExpand from '../components/FAPickerExpand.jsx';
import ReactTooltip from 'react-tooltip';

class FAPickerField extends Component {

    constructor(props) {
        super(props);

        //for recent list
        let recentIconList;

        //create or get the array for favorites
        if (localStorage.getItem("ss-fa-picker-recent") === null) {
            recentIconList = [];
        }else{
            recentIconList = JSON.parse(localStorage.getItem("ss-fa-picker-recent"));
        }

        this.state = {
            value: props.value ? props.value : "",
            iconList: [],
            filteredList: [],
            iconVersion: '',
            iconTotal: '',
            isSharpDisabled: props.data.isSharpDisabled ? props.data.isSharpDisabled : false,
            activeFilterType: "all",
            activeFilterFamily: "",
            searchValue: null,
            pro: props.data.pro ? props.data.pro : false,
            iconHolderDisplay: "hide",
            recentList: recentIconList,
            recentListHolderToggle: false,
            taskLink: props.data.taskLink ? props.data.taskLink : false,
            ajaxLink: props.data.iconAjax ? props.data.iconAjax : false,
            loadingIcons: true,
            iconFamilies: [],
            iconStyles: [],
        };

        this.handleChange = this.handleChange.bind(this);
        //handle clicking on a filter all, bold, etc
        this.handleFilterTypeClick = this.handleFilterTypeClick.bind(this);
        //handle search icons
        this.searchIcons = this.searchIcons.bind(this);
        //handle toggling icon holder
        this.toggleIconHolder = this.toggleIconHolder.bind(this);
        //handle clicking on recent icon list button
        this.handleClickRecentList = this.handleClickRecentList.bind(this);
        // handle clicking on the family type
        this.handleFilterFamilyClick = this.handleFilterFamilyClick.bind(this);
    }

    /**
     * handle when a new icon is selected
     * the icon click event passes to this handler
     */
    handleChange({value}) {
        const { onAutofill, name } = this.props;
        let {recentList} = this.state;
        let recentIndex = -1;

        //if item clicked is not in the array add
        //to the begin of array.
        recentIndex = recentList.indexOf(value);
        if (recentIndex == -1 && value !== "") {
            //add new item to the start of the recent array
            recentList.unshift(value);

            //if there is more than 12 items in the recent array
            //delete the last one
            if (recentList.length >= 25) {
                recentList.splice(24, 1);
            }

            //set the local storage
            localStorage.setItem("ss-fa-picker-recent", JSON.stringify(recentList));
        }

        //update the state
        this.setState({
            value: value,
            recentList: recentList,
            recentListHolderToggle: false,
        });

        const newValue = value;

        if (typeof onAutofill === 'function') {
            onAutofill(`${name}`, newValue);
        }
    }

    /**
     * handles what happens when the recent list
     * button is clicked
     */
    handleClickRecentList() {
        const {recentListHolderToggle} = this.state;
        let recentIconList;

        //create or get the array for favorites
        if (localStorage.getItem("ss-fa-picker-recent") === null) {
            recentIconList = [];
        }else{
            recentIconList = JSON.parse(localStorage.getItem("ss-fa-picker-recent"));
        }

        //update the state
        this.setState({
            recentList: recentIconList,
            recentListHolderToggle: recentListHolderToggle == false ? true : false,
        });
    }

    /**
     * handles filtering down the list
     * when all, bold, etc is clicked
     */
    handleFilterTypeClick(value) {
        this.setState({
            filteredList: [],
        },
        () => {
            // update the filtered list as we want to always have a reference to the full list
            // also clear the search field
            this.setState({
                filteredList: this.filterByType(value),
                activeFilterType: value,
                searchValue: "",
                recentListHolderToggle: false,
            })
        });
    }

    handleFilterFamilyClick(value) {
        this.setState({
            filteredList: [],
        },
        () => {
            // update the filtered list as we want to always have a reference to the full list
            // also clear the search field
            this.setState({
                filteredList: this.filterByFamily(value),
                activeFilterFamily: value,
                // set filter stylesa to the first one in the icons styles
                activeFilterType: this.state.iconStyles[0],
                searchValue: "",
                recentListHolderToggle: false,
            });
        });
    }

    /**
     * Filter down the list based on the selected type
     *
     * @param {string} value the type to filter too
     * @returns {array} of new icons filter down by type
     */
    filterByType(value) {
        // account for brands
        // let activeFilterFamily = (this.state.activeFilterFamily != 'classic' && value == 'brands') ?  'classic' : this.state.activeFilterFamily;
        // account for brands
        // value = (value == "all" && this.state.activeFilterType == 'brands') ? 'brands' : value;

        // set the state
        // this.setState({
        //     activeFilterFamily: activeFilterFamily,
        // });

        // determine if we should default back to the list
        // if (activeFilterFamily == 'sharp') {
        //     // filter the new list to only show sharp icons and the type selected
        //     newList = this.state.iconList.filter((icon) => {
        //         if (value == "all") {
        //             return icon.iconFamily.includes('sharp');
        //         } else {
        //             return icon.iconStyle.includes(value) && icon.iconFamily.includes('sharp');
        //         }
        //     });
        // } else if (activeFilterFamily == 'duotone') {
        //     // filter the new list to only show duotone icons and the type selected
        //     newList = this.state.iconList.filter((icon) => {
        //         if (value == "all") {
        //             return icon.iconFamily.includes('duotone')
        //         } else {
        //             return icon.iconStyle.includes(value)
        //         }
        //     });
        // } else {
        //     //filter the new list to exclude sharp and return only classic icons
        //     newList = this.state.iconList.filter((icon) => {
        //         if (value == "all") {
        //             return !icon.iconFamily.includes('sharp') && !icon.iconStyle.includes('brands')
        //         } else {
        //             return icon.iconStyle.includes(value) && (!icon.iconFamily.includes('sharp'))
        //         }

        //     });
        // }

        // @todo if brands is selected reset everything
        return this.state.iconList.filter((icon) => {
            return (icon.iconStyle == value && icon.iconFamily == this.state.activeFilterFamily);
        });

    }

    filterByFamily(value) {
        let newList = "";

        console.log(this.state.activeFilterType);

        return this.state.iconList.filter((icon) => {
            if (this.state.activeFilterType !== 'all') {
                return (icon.iconFamily == value && icon.iconStyle == this.state.activeFilterType);
            } else {
                return (icon.iconFamily == value);
            }
        });
    }

    /**
     * Search the icons for the desired icons
     *
     * @param {string} value the value to filter the icons by
     */
    searchIcons(value) {
        let newList = "";

        //check to see if we have a value to filter by
        if (value === "") {
            //filter list by active filter
            newList = this.filterByType(this.state.activeFilterType);
        } else if (this.state.activeFilterFamily !== 'classic') {
            newList = this.filterByFamily(this.state.activeFilterFamily).filter(icon => icon.searchName.includes(value));
        } else {
            // filter the filterlist by the searchName as we don't want far,fab to be
            // determining factors
            // this is filtering by type
            newList = this.filterByType(this.state.activeFilterType).filter(icon => icon.searchName.includes(value));
        }

        //update the filtered list as we want to always have a reference to the full list
        this.setState({
            filteredList: newList,
            searchValue: value,
        });
    }

    /**
     * Adds disabled to the type menu item if it needs to be disbaled
     *
     * @param {string} value the class to check
     * @returns {string} of classes
     */
    getTypeMenuClasses(value) {
        let classes = [];

        // should this be active?
        if (this.state.activeFilterType == value) {
            classes.push('active');
        }

        // account for brands
        if (this.state.activeFilterType == 'brands' && this.state.activeFilterFamily == 'classic') {
            classes.push('active');
        }

        // should pro classes be disabled
        if (value == 'light' || value == 'duotone' || value == 'thin') {
            if (this.state.pro !== true) {
                classes.push('disabled');
            }
        }

        // should this be disable for sharp?
        if (value == 'brands' || value == 'duotone') {
            if (this.state.activeFilterFamily == 'sharp') {
                classes.push('disabled');
            }
        }

        // should this be disable for duotone?
        // @todo wtf? lol
        if (value == 'regular' || value == 'light' || value == 'thin' || value == 'brands' || value == 'solid' || value == 'all' || value == 'duotone') {
            if (this.state.activeFilterType == 'brands') {
                classes.push('disabled');
            }
        }

        return classes.join(' ');
    }

    getFamilyMenuClasses(value) {
        let classes = '';

        // should this be active?
        if (this.state.activeFilterFamily == value && this.state.activeFilterType != 'brands') {
            classes = 'active-family';
        }

        // if we have brands click, which is not a family but being treated as one, activate button
        if (this.state.activeFilterType == 'brands' && value == 'brands') {
            classes = 'active-family';
        }

        return classes;
    }

    /**
     * Toggle the icon holder
    */
   toggleIconHolder() {
       let classname = (this.state.iconHolderDisplay === "hide") ? "show" : "hide";
       let families = ['classic', 'sharp', 'brands'];
       let activeIcon = this.state.value;
       let activeFamily = null;
       const {ajaxLink} = this.state;

        // if holder is being open
        if (classname == 'show' && activeIcon) {
            families.forEach(element => {
                if (activeIcon.includes(element)) {
                    activeFamily = element;
                }
            });
        }

        // if we have an active family already atempt to switch tabs
        if (activeFamily) {
            if (activeFamily == 'brands') {
                this.handleFilterTypeClick(activeFamily)
            } else {
                this.handleFilterFamilyClick(activeFamily)
            }
        }

        //set the state
        this.setState({
            iconHolderDisplay: classname,
        });


        if (fullIconList.length == 0) {
            // @todo should only happen once per component - maybe even have it stored as a var and check to see if it's set before doing this?
            fetch(ajaxLink)
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error: ${response.status}`);
                    }

                    return response.json();
                })
                .then(data => {
                    const fullIconListArray = Array.isArray(data.icons) ? data.icons : Object.values(data.icons);

                    // @todo this should move filtered list to a handle
                    this.setState({
                        iconList: fullIconListArray,
                        filteredList: fullIconListArray ? fullIconListArray.filter((icon) => {
                            return !icon.iconFamily.includes('sharp') && !icon.iconStyle.includes('brands');
                        }) : null,
                        iconTotal: data.iconAmount,
                        iconVersion: data.iconVersion,
                        loadingIcons: false,
                        iconFamilies: Object.values(data.families),
                        iconStyles: Object.values(data.styles),
                    });

                    console.log(Object.values(data.families));
                    console.log(Object.values(data.styles));

                    // update on the page
                    fullIconList = fullIconListArray;
                    iconAmount = data.iconAmount;
                    iconVersion = data.iconVersion;
                    iconFamilies = Object.values(data.families);
                    iconStyles = Object.values(data.styles);
                })
                .catch(error => {
                    console.error("Request failed:", error);
                    this.setState({
                        loadingIcons: false,
                    });
                });
        } else {
            // load from var
            this.setState({
                iconList: fullIconList,
                filteredList: fullIconList ? fullIconList.filter((icon) => {
                    return !icon.iconFamily.includes('sharp') && !icon.iconStyle.includes('brands');
                }) : null,
                iconTotal: iconAmount,
                iconVersion: iconVersion,
                loadingIcons: false,
                iconFamilies: iconFamilies,
                iconStyles: iconStyles,
            });
        }
    }

    render() {
        const {value,filteredList,iconVersion,iconTotal,searchValue,iconHolderDisplay,recentList,recentListHolderToggle,taskLink,loadingIcons,iconFamilies,iconStyles} = this.state;
        const {FieldGroup} = this.props;
        const newProps = {
            ...this.props,
            className: classNames('fapicker-field')
          };

        const recentIconRenderedList = recentList.map((icon) =>
            <FAPickerIcon className={this.state.value == icon ? 'active' : null} fullIconName={icon} onChange={this.handleChange}/>
        );

        //translations
        const allTranslated = ss.i18n._t('FontAwesomeIconPicker.ALL', 'All');
        const solidTranslated = ss.i18n._t('FontAwesomeIconPicker.SOLID', 'Solid');
        const regularTranslated = ss.i18n._t('FontAwesomeIconPicker.REGULAR', 'Regular');
        const lightTranslated = ss.i18n._t('FontAwesomeIconPicker.LIGHT', 'Light');
        const duotoneTranslated = ss.i18n._t('FontAwesomeIconPicker.DUOTONE', 'Duotone');
        const brandsTranslated = ss.i18n._t('FontAwesomeIconPicker.BRANDS', 'Brands');
        const thinTranslated = ss.i18n._t('FontAwesomeIconPicker.THIN', 'Thin');

        let familyToggle;
        if (!this.state.isSharpDisabled && this.state.pro) {
            familyToggle = <div className={classNames(iconHolderDisplay, 'family-select-holder')}>
                {iconFamilies.map((icon, id) => {
                    return(<span onClick={() => this.handleFilterFamilyClick(icon)} className={'family-select__button ' + this.getFamilyMenuClasses(icon)}>{icon}</span>);
                })}
            </div>
        } else {
            // @todo
            familyToggle = <div className={classNames(iconHolderDisplay, 'family-select-holder')}>
                <span onClick={() => this.handleFilterFamilyClick('classic')} className={'family-select__button ' + this.getFamilyMenuClasses('classic')}>Classic</span>
                {/* the below is actually a type, but because fontawesome treats it as a family, we moved it to the family bar */}
                <span onClick={() => this.handleFilterTypeClick('brands')} className={'family-select__button ' + this.getFamilyMenuClasses('brands')}>{brandsTranslated}</span>
            </div>
        }

        // @todo needs adjusted
        let noIconWarning;
        if (filteredList.length == 0 && (!iconVersion || !iconTotal) && !loadingIcons) {
            noIconWarning = <p className='alert alert-warning'>
                <span>Please run the following <a href={taskLink} target="_blank">task</a> to generate the data for the field.</span>
            </p>;
        }

        return (
            <FieldGroup {...newProps}>
                <ReactTooltip />
                <div className={classNames(iconHolderDisplay == "hide" ? "" : "expand", "fapicker-icons", loadingIcons ? "loading" : "")}>
                    <div class="fapicker-icons__search-holder">
                        <span class="fapicker-icons__holder__icon">
                            <FAPickerRemove currentValue={value} onChange={this.handleChange} />
                            <i class={value} data-tip={value}></i>
                        </span>
                        <input type="text" value={searchValue} className={classNames(iconHolderDisplay, "text")} placeholder="Filter..." onChange={(e) => this.searchIcons(e.target.value)}/>
                        <span className={classNames(iconHolderDisplay, "fapicker-icons__recent-icon-button")} data-tip="Recently used icons" onClick={() => this.handleClickRecentList()}><i class="fas fa-redo"></i></span>
                        <div className={classNames(recentListHolderToggle == true ? "list-open" : "hide", iconHolderDisplay, "fapicker-icons__recent-icon-list")}>
                            {recentIconRenderedList}
                        </div>
                    </div>

                    {familyToggle}

                    <ul className={classNames(iconHolderDisplay, "fapicker-icons__type-selector")}>
                        {/* <li onClick={() => this.handleFilterTypeClick('all')} class={this.getTypeMenuClasses('all')}>{allTranslated}</li>
                        <li onClick={() => this.handleFilterTypeClick('solid')} class={this.getTypeMenuClasses('solid')}>{solidTranslated}</li>
                        <li onClick={() => this.handleFilterTypeClick('regular')} class={this.getTypeMenuClasses('regular')}>{regularTranslated}</li>
                        <li onClick={() => this.handleFilterTypeClick('light')} class={this.getTypeMenuClasses('light')}>{lightTranslated}</li>
                        <li onClick={() => this.handleFilterTypeClick('thin')} class={this.getTypeMenuClasses('thin')}>{thinTranslated}</li>
                        <li onClick={() => this.handleFilterTypeClick('duotone')} class={this.getTypeMenuClasses('duotone')}>{duotoneTranslated}</li> */}
                        {iconStyles.map((icon, id) => {
                            // @todo translations
                            return(<li onClick={() => this.handleFilterTypeClick(icon)} class={this.getTypeMenuClasses(icon)}>{icon}</li>);
                        })}
                    </ul>

                    <div className={classNames(iconHolderDisplay, "fapicker-icons__holder")}>
                        <div>
                            <PaginatedList
                                list={filteredList}
                                itemsPerPage={100}

                                renderList={(icons, key) => (
                                    icons.map((icon, id) => {
                                        const fullName = 'fa-' + icon.iconFamily + ' fa-' + icon.iconStyle + ' fa-' + icon.shortName;
                                        return <FAPickerIcon className={(this.state.value == fullName ? 'active' : null)} iconValue={icon} onChange={this.handleChange}/>;
                                    })
                                )}
                            />
                        </div>
                        <div class="loader"><i class="fa-solid fa-spinner fa-spin"></i></div>
                    </div>

                    <div class="fapicker-icons__bottom">
                        <span className={classNames(iconHolderDisplay, "small version")}>Version <strong>{iconVersion}</strong></span>
                        <span className={classNames(iconHolderDisplay, "small icons")}><strong>{iconTotal}</strong> Icons</span>
                        <FAPickerExpand toggleIconHolder={this.toggleIconHolder} currentValue={iconHolderDisplay} />
                    </div>
                </div>
                { noIconWarning }
            </FieldGroup>
        )
    }
}

FAPickerField.defaultProps = {
    extraClass: '',
    value: ''
};

FAPickerField.propTypes = {
    extraClass: PropTypes.string,
    id: PropTypes.string,
    name: PropTypes.string.isRequired,
    children: PropTypes.array.isRequired,
    onAutofill: PropTypes.func,
    onChange: PropTypes.func,
    value: PropTypes.string,
    readOnly: PropTypes.bool
};

//export default FAPickerField;
export { FAPickerField as Component };

export default inject(
    ['FieldGroup']
  )(FAPickerField);
