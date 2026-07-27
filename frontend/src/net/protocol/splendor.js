/*eslint-disable block-scoped-var, id-length, no-control-regex, no-magic-numbers, no-prototype-builtins, no-redeclare, no-shadow, no-var, sort-vars*/
import $protobuf from "protobufjs/minimal";

// Common aliases
const $Reader = $protobuf.Reader, $Writer = $protobuf.Writer, $util = $protobuf.util;

// Exported root namespace
const $root = $protobuf.roots["default"] || ($protobuf.roots["default"] = {});
/**
 * MessageDescriptor Interface
 * @interface MessageDescriptor<T>
 * @property {string} className
 * @property {string} classFullName
 * @property {number} index
 * @property {function} [decode]
 * @property {function} [encode]
 * @property {FileDescriptor} file
 */
/**
 * FileDescriptor Interface
 * @interface FileDescriptor
 * @property {string} fileName
 */
/**
 * IMessage Interface
 * @interface IMessage
 * @property {MessageDescriptor<IMessage>} [descriptor]
 */

export const boardgame = $root.boardgame = (() => {

    /**
     * Namespace boardgame.
     * @exports boardgame
     * @namespace
     */
    const boardgame = {};

    boardgame.splendor = (function() {

        /**
         * Namespace splendor.
         * @memberof boardgame
         * @namespace
         */
        const splendor = {};

        /**
         * static fileName: string. Added by GameAnvil.
         * @member {string} fileName
         * @memberof boardgame.splendor
         * @static
         */
        splendor.fileName = "protocol.proto";

        /**
         * GemColor enum.
         * @name boardgame.splendor.GemColor
         * @enum {number}
         * @property {number} GEM_UNKNOWN=0 GEM_UNKNOWN value
         * @property {number} EMERALD=1 EMERALD value
         * @property {number} SAPPHIRE=2 SAPPHIRE value
         * @property {number} RUBY=3 RUBY value
         * @property {number} DIAMOND=4 DIAMOND value
         * @property {number} ONYX=5 ONYX value
         * @property {number} GOLD=6 GOLD value
         */
        splendor.GemColor = (function() {
            const valuesById = {}, values = Object.create(valuesById);
            values[valuesById[0] = "GEM_UNKNOWN"] = 0;
            values[valuesById[1] = "EMERALD"] = 1;
            values[valuesById[2] = "SAPPHIRE"] = 2;
            values[valuesById[3] = "RUBY"] = 3;
            values[valuesById[4] = "DIAMOND"] = 4;
            values[valuesById[5] = "ONYX"] = 5;
            values[valuesById[6] = "GOLD"] = 6;
            return values;
        })();

        /**
         * Tier enum.
         * @name boardgame.splendor.Tier
         * @enum {number}
         * @property {number} TIER_UNKNOWN=0 TIER_UNKNOWN value
         * @property {number} TIER_1=1 TIER_1 value
         * @property {number} TIER_2=2 TIER_2 value
         * @property {number} TIER_3=3 TIER_3 value
         */
        splendor.Tier = (function() {
            const valuesById = {}, values = Object.create(valuesById);
            values[valuesById[0] = "TIER_UNKNOWN"] = 0;
            values[valuesById[1] = "TIER_1"] = 1;
            values[valuesById[2] = "TIER_2"] = 2;
            values[valuesById[3] = "TIER_3"] = 3;
            return values;
        })();

        /**
         * TakeMode enum.
         * @name boardgame.splendor.TakeMode
         * @enum {number}
         * @property {number} TAKE_UNKNOWN=0 TAKE_UNKNOWN value
         * @property {number} THREE_DIFFERENT=1 THREE_DIFFERENT value
         * @property {number} TWO_SAME=2 TWO_SAME value
         */
        splendor.TakeMode = (function() {
            const valuesById = {}, values = Object.create(valuesById);
            values[valuesById[0] = "TAKE_UNKNOWN"] = 0;
            values[valuesById[1] = "THREE_DIFFERENT"] = 1;
            values[valuesById[2] = "TWO_SAME"] = 2;
            return values;
        })();

        /**
         * CardSource enum.
         * @name boardgame.splendor.CardSource
         * @enum {number}
         * @property {number} SRC_UNKNOWN=0 SRC_UNKNOWN value
         * @property {number} BOARD=1 BOARD value
         * @property {number} RESERVED=2 RESERVED value
         */
        splendor.CardSource = (function() {
            const valuesById = {}, values = Object.create(valuesById);
            values[valuesById[0] = "SRC_UNKNOWN"] = 0;
            values[valuesById[1] = "BOARD"] = 1;
            values[valuesById[2] = "RESERVED"] = 2;
            return values;
        })();

        /**
         * RoomState enum.
         * @name boardgame.splendor.RoomState
         * @enum {number}
         * @property {number} ROOM_WAITING=0 ROOM_WAITING value
         * @property {number} ROOM_DEALING=1 ROOM_DEALING value
         * @property {number} ROOM_PLAYING=2 ROOM_PLAYING value
         * @property {number} ROOM_FINISHING=3 ROOM_FINISHING value
         * @property {number} ROOM_RESULT=4 ROOM_RESULT value
         */
        splendor.RoomState = (function() {
            const valuesById = {}, values = Object.create(valuesById);
            values[valuesById[0] = "ROOM_WAITING"] = 0;
            values[valuesById[1] = "ROOM_DEALING"] = 1;
            values[valuesById[2] = "ROOM_PLAYING"] = 2;
            values[valuesById[3] = "ROOM_FINISHING"] = 3;
            values[valuesById[4] = "ROOM_RESULT"] = 4;
            return values;
        })();

        /**
         * PlayerConn enum.
         * @name boardgame.splendor.PlayerConn
         * @enum {number}
         * @property {number} CONN_CONNECTED=0 CONN_CONNECTED value
         * @property {number} CONN_DISCONNECTED=1 CONN_DISCONNECTED value
         * @property {number} CONN_DROPPED=2 CONN_DROPPED value
         */
        splendor.PlayerConn = (function() {
            const valuesById = {}, values = Object.create(valuesById);
            values[valuesById[0] = "CONN_CONNECTED"] = 0;
            values[valuesById[1] = "CONN_DISCONNECTED"] = 1;
            values[valuesById[2] = "CONN_DROPPED"] = 2;
            return values;
        })();

        splendor.EnterRoomReq = (function() {

            /**
             * Properties of an EnterRoomReq.
             * @memberof boardgame.splendor
             * @interface IEnterRoomReq
             * @extends IMessage
             * @property {string|null} [nickname] EnterRoomReq nickname
             */

            /**
             * Constructs a new EnterRoomReq.
             * @memberof boardgame.splendor
             * @classdesc Represents an EnterRoomReq.
             * @implements IEnterRoomReq
             * @implements MessageDescriptor<EnterRoomReq>
             * @constructor
             * @param {boardgame.splendor.IEnterRoomReq=} [properties] Properties to set
             */
            function EnterRoomReq(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.EnterRoomReq
             * @static
             */
            EnterRoomReq.className = "EnterRoomReq";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.EnterRoomReq
             * @static
             */
            EnterRoomReq.classFullName = "boardgame.splendor.EnterRoomReq";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.EnterRoomReq
             * @static
             */
            EnterRoomReq.index = 0;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.EnterRoomReq
             * @static
             */
            EnterRoomReq.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.EnterRoomReq
             * @instance
             */
            EnterRoomReq.prototype.className = "EnterRoomReq";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.EnterRoomReq
             * @instance
             */
            EnterRoomReq.prototype.classFullName = "boardgame.splendor.EnterRoomReq";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.EnterRoomReq
             * @instance
             */
            EnterRoomReq.prototype.index = 0;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<EnterRoomReq>} descriptor
             * @memberof boardgame.splendor.EnterRoomReq
             * @instance
             */
            EnterRoomReq.prototype.descriptor = EnterRoomReq;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.EnterRoomReq
             * @instance
             */
            EnterRoomReq.prototype.file = splendor;

            /**
             * EnterRoomReq nickname.
             * @member {string} nickname
             * @memberof boardgame.splendor.EnterRoomReq
             * @instance
             */
            EnterRoomReq.prototype.nickname = "";

            /**
             * Creates a new EnterRoomReq instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.EnterRoomReq
             * @static
             * @param {boardgame.splendor.IEnterRoomReq=} [properties] Properties to set
             * @returns {boardgame.splendor.EnterRoomReq} EnterRoomReq instance
             */
            EnterRoomReq.create = function create(properties) {
                return new EnterRoomReq(properties);
            };

            /**
             * Encodes the specified EnterRoomReq message. Does not implicitly {@link boardgame.splendor.EnterRoomReq.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.EnterRoomReq
             * @static
             * @param {boardgame.splendor.EnterRoomReq} message EnterRoomReq message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            EnterRoomReq.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.nickname != null && Object.hasOwnProperty.call(message, "nickname"))
                    writer.uint32(/* id 1, wireType 2 =*/10).string(message.nickname);
                return writer;
            };

            /**
             * Decodes an EnterRoomReq message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.EnterRoomReq
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.EnterRoomReq} EnterRoomReq
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            EnterRoomReq.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.EnterRoomReq();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.nickname = reader.string();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for EnterRoomReq
             * @function getTypeUrl
             * @memberof boardgame.splendor.EnterRoomReq
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            EnterRoomReq.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.EnterRoomReq";
            };

            return EnterRoomReq;
        })();

        splendor.RoomInfoNoti = (function() {

            /**
             * Properties of a RoomInfoNoti.
             * @memberof boardgame.splendor
             * @interface IRoomInfoNoti
             * @extends IMessage
             * @property {number|Long|null} [roomId] RoomInfoNoti roomId
             * @property {string|null} [roomCode] RoomInfoNoti roomCode
             * @property {boolean|null} [isPublic] RoomInfoNoti isPublic
             * @property {boardgame.splendor.RoomState|null} [state] RoomInfoNoti state
             * @property {number|Long|null} [hostUserId] RoomInfoNoti hostUserId
             * @property {number|null} [maxPlayers] RoomInfoNoti maxPlayers
             * @property {Array.<boardgame.splendor.PlayerPublic>|null} [players] RoomInfoNoti players
             */

            /**
             * Constructs a new RoomInfoNoti.
             * @memberof boardgame.splendor
             * @classdesc Represents a RoomInfoNoti.
             * @implements IRoomInfoNoti
             * @implements MessageDescriptor<RoomInfoNoti>
             * @constructor
             * @param {boardgame.splendor.IRoomInfoNoti=} [properties] Properties to set
             */
            function RoomInfoNoti(properties) {
                this.players = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.RoomInfoNoti
             * @static
             */
            RoomInfoNoti.className = "RoomInfoNoti";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.RoomInfoNoti
             * @static
             */
            RoomInfoNoti.classFullName = "boardgame.splendor.RoomInfoNoti";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.RoomInfoNoti
             * @static
             */
            RoomInfoNoti.index = 1;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.RoomInfoNoti
             * @static
             */
            RoomInfoNoti.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.className = "RoomInfoNoti";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.classFullName = "boardgame.splendor.RoomInfoNoti";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.index = 1;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<RoomInfoNoti>} descriptor
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.descriptor = RoomInfoNoti;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.file = splendor;

            /**
             * RoomInfoNoti roomId.
             * @member {number|Long} roomId
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.roomId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * RoomInfoNoti roomCode.
             * @member {string} roomCode
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.roomCode = "";

            /**
             * RoomInfoNoti isPublic.
             * @member {boolean} isPublic
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.isPublic = false;

            /**
             * RoomInfoNoti state.
             * @member {boardgame.splendor.RoomState} state
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.state = 0;

            /**
             * RoomInfoNoti hostUserId.
             * @member {number|Long} hostUserId
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.hostUserId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * RoomInfoNoti maxPlayers.
             * @member {number} maxPlayers
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.maxPlayers = 0;

            /**
             * RoomInfoNoti players.
             * @member {Array.<boardgame.splendor.PlayerPublic>} players
             * @memberof boardgame.splendor.RoomInfoNoti
             * @instance
             */
            RoomInfoNoti.prototype.players = $util.emptyArray;

            /**
             * Creates a new RoomInfoNoti instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.RoomInfoNoti
             * @static
             * @param {boardgame.splendor.IRoomInfoNoti=} [properties] Properties to set
             * @returns {boardgame.splendor.RoomInfoNoti} RoomInfoNoti instance
             */
            RoomInfoNoti.create = function create(properties) {
                return new RoomInfoNoti(properties);
            };

            /**
             * Encodes the specified RoomInfoNoti message. Does not implicitly {@link boardgame.splendor.RoomInfoNoti.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.RoomInfoNoti
             * @static
             * @param {boardgame.splendor.RoomInfoNoti} message RoomInfoNoti message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            RoomInfoNoti.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.roomId != null && Object.hasOwnProperty.call(message, "roomId"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int64(message.roomId);
                if (message.roomCode != null && Object.hasOwnProperty.call(message, "roomCode"))
                    writer.uint32(/* id 2, wireType 2 =*/18).string(message.roomCode);
                if (message.isPublic != null && Object.hasOwnProperty.call(message, "isPublic"))
                    writer.uint32(/* id 3, wireType 0 =*/24).bool(message.isPublic);
                if (message.state != null && Object.hasOwnProperty.call(message, "state"))
                    writer.uint32(/* id 4, wireType 0 =*/32).int32(message.state);
                if (message.hostUserId != null && Object.hasOwnProperty.call(message, "hostUserId"))
                    writer.uint32(/* id 5, wireType 0 =*/40).int64(message.hostUserId);
                if (message.maxPlayers != null && Object.hasOwnProperty.call(message, "maxPlayers"))
                    writer.uint32(/* id 6, wireType 0 =*/48).int32(message.maxPlayers);
                if (message.players != null && message.players.length)
                    for (let i = 0; i < message.players.length; ++i)
                        $root.boardgame.splendor.PlayerPublic.encode(message.players[i], writer.uint32(/* id 7, wireType 2 =*/58).fork(), q + 1).ldelim();
                return writer;
            };

            /**
             * Decodes a RoomInfoNoti message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.RoomInfoNoti
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.RoomInfoNoti} RoomInfoNoti
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            RoomInfoNoti.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.RoomInfoNoti();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.roomId = reader.int64();
                            break;
                        }
                    case 2: {
                            message.roomCode = reader.string();
                            break;
                        }
                    case 3: {
                            message.isPublic = reader.bool();
                            break;
                        }
                    case 4: {
                            message.state = reader.int32();
                            break;
                        }
                    case 5: {
                            message.hostUserId = reader.int64();
                            break;
                        }
                    case 6: {
                            message.maxPlayers = reader.int32();
                            break;
                        }
                    case 7: {
                            if (!(message.players && message.players.length))
                                message.players = [];
                            message.players.push($root.boardgame.splendor.PlayerPublic.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for RoomInfoNoti
             * @function getTypeUrl
             * @memberof boardgame.splendor.RoomInfoNoti
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            RoomInfoNoti.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.RoomInfoNoti";
            };

            return RoomInfoNoti;
        })();

        splendor.PlayerReadyReq = (function() {

            /**
             * Properties of a PlayerReadyReq.
             * @memberof boardgame.splendor
             * @interface IPlayerReadyReq
             * @extends IMessage
             * @property {boolean|null} [ready] PlayerReadyReq ready
             */

            /**
             * Constructs a new PlayerReadyReq.
             * @memberof boardgame.splendor
             * @classdesc Represents a PlayerReadyReq.
             * @implements IPlayerReadyReq
             * @implements MessageDescriptor<PlayerReadyReq>
             * @constructor
             * @param {boardgame.splendor.IPlayerReadyReq=} [properties] Properties to set
             */
            function PlayerReadyReq(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.PlayerReadyReq
             * @static
             */
            PlayerReadyReq.className = "PlayerReadyReq";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.PlayerReadyReq
             * @static
             */
            PlayerReadyReq.classFullName = "boardgame.splendor.PlayerReadyReq";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.PlayerReadyReq
             * @static
             */
            PlayerReadyReq.index = 2;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.PlayerReadyReq
             * @static
             */
            PlayerReadyReq.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.PlayerReadyReq
             * @instance
             */
            PlayerReadyReq.prototype.className = "PlayerReadyReq";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.PlayerReadyReq
             * @instance
             */
            PlayerReadyReq.prototype.classFullName = "boardgame.splendor.PlayerReadyReq";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.PlayerReadyReq
             * @instance
             */
            PlayerReadyReq.prototype.index = 2;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<PlayerReadyReq>} descriptor
             * @memberof boardgame.splendor.PlayerReadyReq
             * @instance
             */
            PlayerReadyReq.prototype.descriptor = PlayerReadyReq;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.PlayerReadyReq
             * @instance
             */
            PlayerReadyReq.prototype.file = splendor;

            /**
             * PlayerReadyReq ready.
             * @member {boolean} ready
             * @memberof boardgame.splendor.PlayerReadyReq
             * @instance
             */
            PlayerReadyReq.prototype.ready = false;

            /**
             * Creates a new PlayerReadyReq instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.PlayerReadyReq
             * @static
             * @param {boardgame.splendor.IPlayerReadyReq=} [properties] Properties to set
             * @returns {boardgame.splendor.PlayerReadyReq} PlayerReadyReq instance
             */
            PlayerReadyReq.create = function create(properties) {
                return new PlayerReadyReq(properties);
            };

            /**
             * Encodes the specified PlayerReadyReq message. Does not implicitly {@link boardgame.splendor.PlayerReadyReq.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.PlayerReadyReq
             * @static
             * @param {boardgame.splendor.PlayerReadyReq} message PlayerReadyReq message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            PlayerReadyReq.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.ready != null && Object.hasOwnProperty.call(message, "ready"))
                    writer.uint32(/* id 1, wireType 0 =*/8).bool(message.ready);
                return writer;
            };

            /**
             * Decodes a PlayerReadyReq message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.PlayerReadyReq
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.PlayerReadyReq} PlayerReadyReq
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            PlayerReadyReq.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.PlayerReadyReq();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.ready = reader.bool();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for PlayerReadyReq
             * @function getTypeUrl
             * @memberof boardgame.splendor.PlayerReadyReq
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            PlayerReadyReq.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.PlayerReadyReq";
            };

            return PlayerReadyReq;
        })();

        splendor.StartGameReq = (function() {

            /**
             * Properties of a StartGameReq.
             * @memberof boardgame.splendor
             * @interface IStartGameReq
             * @extends IMessage
             */

            /**
             * Constructs a new StartGameReq.
             * @memberof boardgame.splendor
             * @classdesc Represents a StartGameReq.
             * @implements IStartGameReq
             * @implements MessageDescriptor<StartGameReq>
             * @constructor
             * @param {boardgame.splendor.IStartGameReq=} [properties] Properties to set
             */
            function StartGameReq(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.StartGameReq
             * @static
             */
            StartGameReq.className = "StartGameReq";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.StartGameReq
             * @static
             */
            StartGameReq.classFullName = "boardgame.splendor.StartGameReq";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.StartGameReq
             * @static
             */
            StartGameReq.index = 3;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.StartGameReq
             * @static
             */
            StartGameReq.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.StartGameReq
             * @instance
             */
            StartGameReq.prototype.className = "StartGameReq";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.StartGameReq
             * @instance
             */
            StartGameReq.prototype.classFullName = "boardgame.splendor.StartGameReq";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.StartGameReq
             * @instance
             */
            StartGameReq.prototype.index = 3;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<StartGameReq>} descriptor
             * @memberof boardgame.splendor.StartGameReq
             * @instance
             */
            StartGameReq.prototype.descriptor = StartGameReq;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.StartGameReq
             * @instance
             */
            StartGameReq.prototype.file = splendor;

            /**
             * Creates a new StartGameReq instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.StartGameReq
             * @static
             * @param {boardgame.splendor.IStartGameReq=} [properties] Properties to set
             * @returns {boardgame.splendor.StartGameReq} StartGameReq instance
             */
            StartGameReq.create = function create(properties) {
                return new StartGameReq(properties);
            };

            /**
             * Encodes the specified StartGameReq message. Does not implicitly {@link boardgame.splendor.StartGameReq.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.StartGameReq
             * @static
             * @param {boardgame.splendor.StartGameReq} message StartGameReq message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            StartGameReq.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                return writer;
            };

            /**
             * Decodes a StartGameReq message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.StartGameReq
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.StartGameReq} StartGameReq
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            StartGameReq.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.StartGameReq();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for StartGameReq
             * @function getTypeUrl
             * @memberof boardgame.splendor.StartGameReq
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            StartGameReq.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.StartGameReq";
            };

            return StartGameReq;
        })();

        splendor.GameStartedNoti = (function() {

            /**
             * Properties of a GameStartedNoti.
             * @memberof boardgame.splendor
             * @interface IGameStartedNoti
             * @extends IMessage
             * @property {number|Long|null} [roomId] GameStartedNoti roomId
             * @property {number|null} [playerCount] GameStartedNoti playerCount
             * @property {Array.<number|Long>|null} [seatOrder] GameStartedNoti seatOrder
             */

            /**
             * Constructs a new GameStartedNoti.
             * @memberof boardgame.splendor
             * @classdesc Represents a GameStartedNoti.
             * @implements IGameStartedNoti
             * @implements MessageDescriptor<GameStartedNoti>
             * @constructor
             * @param {boardgame.splendor.IGameStartedNoti=} [properties] Properties to set
             */
            function GameStartedNoti(properties) {
                this.seatOrder = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.GameStartedNoti
             * @static
             */
            GameStartedNoti.className = "GameStartedNoti";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.GameStartedNoti
             * @static
             */
            GameStartedNoti.classFullName = "boardgame.splendor.GameStartedNoti";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.GameStartedNoti
             * @static
             */
            GameStartedNoti.index = 4;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.GameStartedNoti
             * @static
             */
            GameStartedNoti.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.GameStartedNoti
             * @instance
             */
            GameStartedNoti.prototype.className = "GameStartedNoti";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.GameStartedNoti
             * @instance
             */
            GameStartedNoti.prototype.classFullName = "boardgame.splendor.GameStartedNoti";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.GameStartedNoti
             * @instance
             */
            GameStartedNoti.prototype.index = 4;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<GameStartedNoti>} descriptor
             * @memberof boardgame.splendor.GameStartedNoti
             * @instance
             */
            GameStartedNoti.prototype.descriptor = GameStartedNoti;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.GameStartedNoti
             * @instance
             */
            GameStartedNoti.prototype.file = splendor;

            /**
             * GameStartedNoti roomId.
             * @member {number|Long} roomId
             * @memberof boardgame.splendor.GameStartedNoti
             * @instance
             */
            GameStartedNoti.prototype.roomId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * GameStartedNoti playerCount.
             * @member {number} playerCount
             * @memberof boardgame.splendor.GameStartedNoti
             * @instance
             */
            GameStartedNoti.prototype.playerCount = 0;

            /**
             * GameStartedNoti seatOrder.
             * @member {Array.<number|Long>} seatOrder
             * @memberof boardgame.splendor.GameStartedNoti
             * @instance
             */
            GameStartedNoti.prototype.seatOrder = $util.emptyArray;

            /**
             * Creates a new GameStartedNoti instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.GameStartedNoti
             * @static
             * @param {boardgame.splendor.IGameStartedNoti=} [properties] Properties to set
             * @returns {boardgame.splendor.GameStartedNoti} GameStartedNoti instance
             */
            GameStartedNoti.create = function create(properties) {
                return new GameStartedNoti(properties);
            };

            /**
             * Encodes the specified GameStartedNoti message. Does not implicitly {@link boardgame.splendor.GameStartedNoti.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.GameStartedNoti
             * @static
             * @param {boardgame.splendor.GameStartedNoti} message GameStartedNoti message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            GameStartedNoti.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.roomId != null && Object.hasOwnProperty.call(message, "roomId"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int64(message.roomId);
                if (message.playerCount != null && Object.hasOwnProperty.call(message, "playerCount"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int32(message.playerCount);
                if (message.seatOrder != null && message.seatOrder.length) {
                    writer.uint32(/* id 3, wireType 2 =*/26).fork();
                    for (let i = 0; i < message.seatOrder.length; ++i)
                        writer.int64(message.seatOrder[i]);
                    writer.ldelim();
                }
                return writer;
            };

            /**
             * Decodes a GameStartedNoti message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.GameStartedNoti
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.GameStartedNoti} GameStartedNoti
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            GameStartedNoti.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.GameStartedNoti();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.roomId = reader.int64();
                            break;
                        }
                    case 2: {
                            message.playerCount = reader.int32();
                            break;
                        }
                    case 3: {
                            if (!(message.seatOrder && message.seatOrder.length))
                                message.seatOrder = [];
                            if ((tag & 7) === 2) {
                                let end2 = reader.uint32() + reader.pos;
                                while (reader.pos < end2)
                                    message.seatOrder.push(reader.int64());
                            } else
                                message.seatOrder.push(reader.int64());
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for GameStartedNoti
             * @function getTypeUrl
             * @memberof boardgame.splendor.GameStartedNoti
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            GameStartedNoti.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.GameStartedNoti";
            };

            return GameStartedNoti;
        })();

        splendor.ActionRejectedNoti = (function() {

            /**
             * Properties of an ActionRejectedNoti.
             * @memberof boardgame.splendor
             * @interface IActionRejectedNoti
             * @extends IMessage
             * @property {number|null} [errorCode] ActionRejectedNoti errorCode
             * @property {string|null} [reason] ActionRejectedNoti reason
             * @property {string|null} [reqName] ActionRejectedNoti reqName
             */

            /**
             * Constructs a new ActionRejectedNoti.
             * @memberof boardgame.splendor
             * @classdesc Represents an ActionRejectedNoti.
             * @implements IActionRejectedNoti
             * @implements MessageDescriptor<ActionRejectedNoti>
             * @constructor
             * @param {boardgame.splendor.IActionRejectedNoti=} [properties] Properties to set
             */
            function ActionRejectedNoti(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @static
             */
            ActionRejectedNoti.className = "ActionRejectedNoti";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @static
             */
            ActionRejectedNoti.classFullName = "boardgame.splendor.ActionRejectedNoti";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @static
             */
            ActionRejectedNoti.index = 5;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @static
             */
            ActionRejectedNoti.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @instance
             */
            ActionRejectedNoti.prototype.className = "ActionRejectedNoti";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @instance
             */
            ActionRejectedNoti.prototype.classFullName = "boardgame.splendor.ActionRejectedNoti";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @instance
             */
            ActionRejectedNoti.prototype.index = 5;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<ActionRejectedNoti>} descriptor
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @instance
             */
            ActionRejectedNoti.prototype.descriptor = ActionRejectedNoti;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @instance
             */
            ActionRejectedNoti.prototype.file = splendor;

            /**
             * ActionRejectedNoti errorCode.
             * @member {number} errorCode
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @instance
             */
            ActionRejectedNoti.prototype.errorCode = 0;

            /**
             * ActionRejectedNoti reason.
             * @member {string} reason
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @instance
             */
            ActionRejectedNoti.prototype.reason = "";

            /**
             * ActionRejectedNoti reqName.
             * @member {string} reqName
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @instance
             */
            ActionRejectedNoti.prototype.reqName = "";

            /**
             * Creates a new ActionRejectedNoti instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @static
             * @param {boardgame.splendor.IActionRejectedNoti=} [properties] Properties to set
             * @returns {boardgame.splendor.ActionRejectedNoti} ActionRejectedNoti instance
             */
            ActionRejectedNoti.create = function create(properties) {
                return new ActionRejectedNoti(properties);
            };

            /**
             * Encodes the specified ActionRejectedNoti message. Does not implicitly {@link boardgame.splendor.ActionRejectedNoti.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @static
             * @param {boardgame.splendor.ActionRejectedNoti} message ActionRejectedNoti message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            ActionRejectedNoti.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.errorCode != null && Object.hasOwnProperty.call(message, "errorCode"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int32(message.errorCode);
                if (message.reason != null && Object.hasOwnProperty.call(message, "reason"))
                    writer.uint32(/* id 2, wireType 2 =*/18).string(message.reason);
                if (message.reqName != null && Object.hasOwnProperty.call(message, "reqName"))
                    writer.uint32(/* id 3, wireType 2 =*/26).string(message.reqName);
                return writer;
            };

            /**
             * Decodes an ActionRejectedNoti message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.ActionRejectedNoti} ActionRejectedNoti
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            ActionRejectedNoti.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.ActionRejectedNoti();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.errorCode = reader.int32();
                            break;
                        }
                    case 2: {
                            message.reason = reader.string();
                            break;
                        }
                    case 3: {
                            message.reqName = reader.string();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for ActionRejectedNoti
             * @function getTypeUrl
             * @memberof boardgame.splendor.ActionRejectedNoti
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            ActionRejectedNoti.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.ActionRejectedNoti";
            };

            return ActionRejectedNoti;
        })();

        splendor.TokenAmount = (function() {

            /**
             * Properties of a TokenAmount.
             * @memberof boardgame.splendor
             * @interface ITokenAmount
             * @extends IMessage
             * @property {boardgame.splendor.GemColor|null} [color] TokenAmount color
             * @property {number|null} [amount] TokenAmount amount
             */

            /**
             * Constructs a new TokenAmount.
             * @memberof boardgame.splendor
             * @classdesc Represents a TokenAmount.
             * @implements ITokenAmount
             * @implements MessageDescriptor<TokenAmount>
             * @constructor
             * @param {boardgame.splendor.ITokenAmount=} [properties] Properties to set
             */
            function TokenAmount(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.TokenAmount
             * @static
             */
            TokenAmount.className = "TokenAmount";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.TokenAmount
             * @static
             */
            TokenAmount.classFullName = "boardgame.splendor.TokenAmount";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.TokenAmount
             * @static
             */
            TokenAmount.index = 6;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.TokenAmount
             * @static
             */
            TokenAmount.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.TokenAmount
             * @instance
             */
            TokenAmount.prototype.className = "TokenAmount";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.TokenAmount
             * @instance
             */
            TokenAmount.prototype.classFullName = "boardgame.splendor.TokenAmount";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.TokenAmount
             * @instance
             */
            TokenAmount.prototype.index = 6;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<TokenAmount>} descriptor
             * @memberof boardgame.splendor.TokenAmount
             * @instance
             */
            TokenAmount.prototype.descriptor = TokenAmount;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.TokenAmount
             * @instance
             */
            TokenAmount.prototype.file = splendor;

            /**
             * TokenAmount color.
             * @member {boardgame.splendor.GemColor} color
             * @memberof boardgame.splendor.TokenAmount
             * @instance
             */
            TokenAmount.prototype.color = 0;

            /**
             * TokenAmount amount.
             * @member {number} amount
             * @memberof boardgame.splendor.TokenAmount
             * @instance
             */
            TokenAmount.prototype.amount = 0;

            /**
             * Creates a new TokenAmount instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.TokenAmount
             * @static
             * @param {boardgame.splendor.ITokenAmount=} [properties] Properties to set
             * @returns {boardgame.splendor.TokenAmount} TokenAmount instance
             */
            TokenAmount.create = function create(properties) {
                return new TokenAmount(properties);
            };

            /**
             * Encodes the specified TokenAmount message. Does not implicitly {@link boardgame.splendor.TokenAmount.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.TokenAmount
             * @static
             * @param {boardgame.splendor.TokenAmount} message TokenAmount message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            TokenAmount.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.color != null && Object.hasOwnProperty.call(message, "color"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int32(message.color);
                if (message.amount != null && Object.hasOwnProperty.call(message, "amount"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int32(message.amount);
                return writer;
            };

            /**
             * Decodes a TokenAmount message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.TokenAmount
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.TokenAmount} TokenAmount
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            TokenAmount.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.TokenAmount();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.color = reader.int32();
                            break;
                        }
                    case 2: {
                            message.amount = reader.int32();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for TokenAmount
             * @function getTypeUrl
             * @memberof boardgame.splendor.TokenAmount
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            TokenAmount.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.TokenAmount";
            };

            return TokenAmount;
        })();

        splendor.PlayerPublic = (function() {

            /**
             * Properties of a PlayerPublic.
             * @memberof boardgame.splendor
             * @interface IPlayerPublic
             * @extends IMessage
             * @property {number|Long|null} [userId] PlayerPublic userId
             * @property {string|null} [nickname] PlayerPublic nickname
             * @property {number|null} [seat] PlayerPublic seat
             * @property {boolean|null} [isHost] PlayerPublic isHost
             * @property {boolean|null} [isReady] PlayerPublic isReady
             * @property {boardgame.splendor.PlayerConn|null} [conn] PlayerPublic conn
             * @property {number|null} [prestige] PlayerPublic prestige
             * @property {Array.<boardgame.splendor.TokenAmount>|null} [tokens] PlayerPublic tokens
             * @property {Array.<boardgame.splendor.TokenAmount>|null} [bonuses] PlayerPublic bonuses
             * @property {Array.<number>|null} [ownedCardIds] PlayerPublic ownedCardIds
             * @property {Array.<number>|null} [reservedCardIds] PlayerPublic reservedCardIds
             * @property {Array.<number>|null} [nobleIds] PlayerPublic nobleIds
             * @property {boolean|null} [mustDiscard] PlayerPublic mustDiscard
             */

            /**
             * Constructs a new PlayerPublic.
             * @memberof boardgame.splendor
             * @classdesc Represents a PlayerPublic.
             * @implements IPlayerPublic
             * @implements MessageDescriptor<PlayerPublic>
             * @constructor
             * @param {boardgame.splendor.IPlayerPublic=} [properties] Properties to set
             */
            function PlayerPublic(properties) {
                this.tokens = [];
                this.bonuses = [];
                this.ownedCardIds = [];
                this.reservedCardIds = [];
                this.nobleIds = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.PlayerPublic
             * @static
             */
            PlayerPublic.className = "PlayerPublic";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.PlayerPublic
             * @static
             */
            PlayerPublic.classFullName = "boardgame.splendor.PlayerPublic";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.PlayerPublic
             * @static
             */
            PlayerPublic.index = 7;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.PlayerPublic
             * @static
             */
            PlayerPublic.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.className = "PlayerPublic";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.classFullName = "boardgame.splendor.PlayerPublic";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.index = 7;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<PlayerPublic>} descriptor
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.descriptor = PlayerPublic;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.file = splendor;

            /**
             * PlayerPublic userId.
             * @member {number|Long} userId
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.userId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * PlayerPublic nickname.
             * @member {string} nickname
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.nickname = "";

            /**
             * PlayerPublic seat.
             * @member {number} seat
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.seat = 0;

            /**
             * PlayerPublic isHost.
             * @member {boolean} isHost
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.isHost = false;

            /**
             * PlayerPublic isReady.
             * @member {boolean} isReady
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.isReady = false;

            /**
             * PlayerPublic conn.
             * @member {boardgame.splendor.PlayerConn} conn
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.conn = 0;

            /**
             * PlayerPublic prestige.
             * @member {number} prestige
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.prestige = 0;

            /**
             * PlayerPublic tokens.
             * @member {Array.<boardgame.splendor.TokenAmount>} tokens
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.tokens = $util.emptyArray;

            /**
             * PlayerPublic bonuses.
             * @member {Array.<boardgame.splendor.TokenAmount>} bonuses
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.bonuses = $util.emptyArray;

            /**
             * PlayerPublic ownedCardIds.
             * @member {Array.<number>} ownedCardIds
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.ownedCardIds = $util.emptyArray;

            /**
             * PlayerPublic reservedCardIds.
             * @member {Array.<number>} reservedCardIds
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.reservedCardIds = $util.emptyArray;

            /**
             * PlayerPublic nobleIds.
             * @member {Array.<number>} nobleIds
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.nobleIds = $util.emptyArray;

            /**
             * PlayerPublic mustDiscard.
             * @member {boolean} mustDiscard
             * @memberof boardgame.splendor.PlayerPublic
             * @instance
             */
            PlayerPublic.prototype.mustDiscard = false;

            /**
             * Creates a new PlayerPublic instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.PlayerPublic
             * @static
             * @param {boardgame.splendor.IPlayerPublic=} [properties] Properties to set
             * @returns {boardgame.splendor.PlayerPublic} PlayerPublic instance
             */
            PlayerPublic.create = function create(properties) {
                return new PlayerPublic(properties);
            };

            /**
             * Encodes the specified PlayerPublic message. Does not implicitly {@link boardgame.splendor.PlayerPublic.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.PlayerPublic
             * @static
             * @param {boardgame.splendor.PlayerPublic} message PlayerPublic message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            PlayerPublic.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.userId != null && Object.hasOwnProperty.call(message, "userId"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int64(message.userId);
                if (message.nickname != null && Object.hasOwnProperty.call(message, "nickname"))
                    writer.uint32(/* id 2, wireType 2 =*/18).string(message.nickname);
                if (message.seat != null && Object.hasOwnProperty.call(message, "seat"))
                    writer.uint32(/* id 3, wireType 0 =*/24).int32(message.seat);
                if (message.isHost != null && Object.hasOwnProperty.call(message, "isHost"))
                    writer.uint32(/* id 4, wireType 0 =*/32).bool(message.isHost);
                if (message.isReady != null && Object.hasOwnProperty.call(message, "isReady"))
                    writer.uint32(/* id 5, wireType 0 =*/40).bool(message.isReady);
                if (message.conn != null && Object.hasOwnProperty.call(message, "conn"))
                    writer.uint32(/* id 6, wireType 0 =*/48).int32(message.conn);
                if (message.prestige != null && Object.hasOwnProperty.call(message, "prestige"))
                    writer.uint32(/* id 7, wireType 0 =*/56).int32(message.prestige);
                if (message.tokens != null && message.tokens.length)
                    for (let i = 0; i < message.tokens.length; ++i)
                        $root.boardgame.splendor.TokenAmount.encode(message.tokens[i], writer.uint32(/* id 8, wireType 2 =*/66).fork(), q + 1).ldelim();
                if (message.bonuses != null && message.bonuses.length)
                    for (let i = 0; i < message.bonuses.length; ++i)
                        $root.boardgame.splendor.TokenAmount.encode(message.bonuses[i], writer.uint32(/* id 9, wireType 2 =*/74).fork(), q + 1).ldelim();
                if (message.ownedCardIds != null && message.ownedCardIds.length) {
                    writer.uint32(/* id 10, wireType 2 =*/82).fork();
                    for (let i = 0; i < message.ownedCardIds.length; ++i)
                        writer.int32(message.ownedCardIds[i]);
                    writer.ldelim();
                }
                if (message.reservedCardIds != null && message.reservedCardIds.length) {
                    writer.uint32(/* id 11, wireType 2 =*/90).fork();
                    for (let i = 0; i < message.reservedCardIds.length; ++i)
                        writer.int32(message.reservedCardIds[i]);
                    writer.ldelim();
                }
                if (message.nobleIds != null && message.nobleIds.length) {
                    writer.uint32(/* id 12, wireType 2 =*/98).fork();
                    for (let i = 0; i < message.nobleIds.length; ++i)
                        writer.int32(message.nobleIds[i]);
                    writer.ldelim();
                }
                if (message.mustDiscard != null && Object.hasOwnProperty.call(message, "mustDiscard"))
                    writer.uint32(/* id 13, wireType 0 =*/104).bool(message.mustDiscard);
                return writer;
            };

            /**
             * Decodes a PlayerPublic message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.PlayerPublic
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.PlayerPublic} PlayerPublic
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            PlayerPublic.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.PlayerPublic();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.userId = reader.int64();
                            break;
                        }
                    case 2: {
                            message.nickname = reader.string();
                            break;
                        }
                    case 3: {
                            message.seat = reader.int32();
                            break;
                        }
                    case 4: {
                            message.isHost = reader.bool();
                            break;
                        }
                    case 5: {
                            message.isReady = reader.bool();
                            break;
                        }
                    case 6: {
                            message.conn = reader.int32();
                            break;
                        }
                    case 7: {
                            message.prestige = reader.int32();
                            break;
                        }
                    case 8: {
                            if (!(message.tokens && message.tokens.length))
                                message.tokens = [];
                            message.tokens.push($root.boardgame.splendor.TokenAmount.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    case 9: {
                            if (!(message.bonuses && message.bonuses.length))
                                message.bonuses = [];
                            message.bonuses.push($root.boardgame.splendor.TokenAmount.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    case 10: {
                            if (!(message.ownedCardIds && message.ownedCardIds.length))
                                message.ownedCardIds = [];
                            if ((tag & 7) === 2) {
                                let end2 = reader.uint32() + reader.pos;
                                while (reader.pos < end2)
                                    message.ownedCardIds.push(reader.int32());
                            } else
                                message.ownedCardIds.push(reader.int32());
                            break;
                        }
                    case 11: {
                            if (!(message.reservedCardIds && message.reservedCardIds.length))
                                message.reservedCardIds = [];
                            if ((tag & 7) === 2) {
                                let end2 = reader.uint32() + reader.pos;
                                while (reader.pos < end2)
                                    message.reservedCardIds.push(reader.int32());
                            } else
                                message.reservedCardIds.push(reader.int32());
                            break;
                        }
                    case 12: {
                            if (!(message.nobleIds && message.nobleIds.length))
                                message.nobleIds = [];
                            if ((tag & 7) === 2) {
                                let end2 = reader.uint32() + reader.pos;
                                while (reader.pos < end2)
                                    message.nobleIds.push(reader.int32());
                            } else
                                message.nobleIds.push(reader.int32());
                            break;
                        }
                    case 13: {
                            message.mustDiscard = reader.bool();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for PlayerPublic
             * @function getTypeUrl
             * @memberof boardgame.splendor.PlayerPublic
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            PlayerPublic.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.PlayerPublic";
            };

            return PlayerPublic;
        })();

        splendor.GameStateNoti = (function() {

            /**
             * Properties of a GameStateNoti.
             * @memberof boardgame.splendor
             * @interface IGameStateNoti
             * @extends IMessage
             * @property {number|Long|null} [roomId] GameStateNoti roomId
             * @property {boardgame.splendor.RoomState|null} [state] GameStateNoti state
             * @property {number|null} [turnNumber] GameStateNoti turnNumber
             * @property {number|Long|null} [currentTurnUserId] GameStateNoti currentTurnUserId
             * @property {number|Long|null} [turnDeadlineEpochMs] GameStateNoti turnDeadlineEpochMs
             * @property {boolean|null} [finalRound] GameStateNoti finalRound
             * @property {Array.<boardgame.splendor.TokenAmount>|null} [bank] GameStateNoti bank
             * @property {Array.<boardgame.splendor.CardView>|null} [boardCards] GameStateNoti boardCards
             * @property {Array.<number>|null} [deckCounts] GameStateNoti deckCounts
             * @property {Array.<boardgame.splendor.NobleView>|null} [nobles] GameStateNoti nobles
             * @property {Array.<boardgame.splendor.PlayerPublic>|null} [players] GameStateNoti players
             */

            /**
             * Constructs a new GameStateNoti.
             * @memberof boardgame.splendor
             * @classdesc Represents a GameStateNoti.
             * @implements IGameStateNoti
             * @implements MessageDescriptor<GameStateNoti>
             * @constructor
             * @param {boardgame.splendor.IGameStateNoti=} [properties] Properties to set
             */
            function GameStateNoti(properties) {
                this.bank = [];
                this.boardCards = [];
                this.deckCounts = [];
                this.nobles = [];
                this.players = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.GameStateNoti
             * @static
             */
            GameStateNoti.className = "GameStateNoti";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.GameStateNoti
             * @static
             */
            GameStateNoti.classFullName = "boardgame.splendor.GameStateNoti";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.GameStateNoti
             * @static
             */
            GameStateNoti.index = 8;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.GameStateNoti
             * @static
             */
            GameStateNoti.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.className = "GameStateNoti";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.classFullName = "boardgame.splendor.GameStateNoti";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.index = 8;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<GameStateNoti>} descriptor
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.descriptor = GameStateNoti;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.file = splendor;

            /**
             * GameStateNoti roomId.
             * @member {number|Long} roomId
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.roomId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * GameStateNoti state.
             * @member {boardgame.splendor.RoomState} state
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.state = 0;

            /**
             * GameStateNoti turnNumber.
             * @member {number} turnNumber
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.turnNumber = 0;

            /**
             * GameStateNoti currentTurnUserId.
             * @member {number|Long} currentTurnUserId
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.currentTurnUserId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * GameStateNoti turnDeadlineEpochMs.
             * @member {number|Long} turnDeadlineEpochMs
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.turnDeadlineEpochMs = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * GameStateNoti finalRound.
             * @member {boolean} finalRound
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.finalRound = false;

            /**
             * GameStateNoti bank.
             * @member {Array.<boardgame.splendor.TokenAmount>} bank
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.bank = $util.emptyArray;

            /**
             * GameStateNoti boardCards.
             * @member {Array.<boardgame.splendor.CardView>} boardCards
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.boardCards = $util.emptyArray;

            /**
             * GameStateNoti deckCounts.
             * @member {Array.<number>} deckCounts
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.deckCounts = $util.emptyArray;

            /**
             * GameStateNoti nobles.
             * @member {Array.<boardgame.splendor.NobleView>} nobles
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.nobles = $util.emptyArray;

            /**
             * GameStateNoti players.
             * @member {Array.<boardgame.splendor.PlayerPublic>} players
             * @memberof boardgame.splendor.GameStateNoti
             * @instance
             */
            GameStateNoti.prototype.players = $util.emptyArray;

            /**
             * Creates a new GameStateNoti instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.GameStateNoti
             * @static
             * @param {boardgame.splendor.IGameStateNoti=} [properties] Properties to set
             * @returns {boardgame.splendor.GameStateNoti} GameStateNoti instance
             */
            GameStateNoti.create = function create(properties) {
                return new GameStateNoti(properties);
            };

            /**
             * Encodes the specified GameStateNoti message. Does not implicitly {@link boardgame.splendor.GameStateNoti.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.GameStateNoti
             * @static
             * @param {boardgame.splendor.GameStateNoti} message GameStateNoti message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            GameStateNoti.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.roomId != null && Object.hasOwnProperty.call(message, "roomId"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int64(message.roomId);
                if (message.state != null && Object.hasOwnProperty.call(message, "state"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int32(message.state);
                if (message.turnNumber != null && Object.hasOwnProperty.call(message, "turnNumber"))
                    writer.uint32(/* id 3, wireType 0 =*/24).int32(message.turnNumber);
                if (message.currentTurnUserId != null && Object.hasOwnProperty.call(message, "currentTurnUserId"))
                    writer.uint32(/* id 4, wireType 0 =*/32).int64(message.currentTurnUserId);
                if (message.turnDeadlineEpochMs != null && Object.hasOwnProperty.call(message, "turnDeadlineEpochMs"))
                    writer.uint32(/* id 5, wireType 0 =*/40).int64(message.turnDeadlineEpochMs);
                if (message.finalRound != null && Object.hasOwnProperty.call(message, "finalRound"))
                    writer.uint32(/* id 6, wireType 0 =*/48).bool(message.finalRound);
                if (message.bank != null && message.bank.length)
                    for (let i = 0; i < message.bank.length; ++i)
                        $root.boardgame.splendor.TokenAmount.encode(message.bank[i], writer.uint32(/* id 7, wireType 2 =*/58).fork(), q + 1).ldelim();
                if (message.boardCards != null && message.boardCards.length)
                    for (let i = 0; i < message.boardCards.length; ++i)
                        $root.boardgame.splendor.CardView.encode(message.boardCards[i], writer.uint32(/* id 8, wireType 2 =*/66).fork(), q + 1).ldelim();
                if (message.deckCounts != null && message.deckCounts.length) {
                    writer.uint32(/* id 9, wireType 2 =*/74).fork();
                    for (let i = 0; i < message.deckCounts.length; ++i)
                        writer.int32(message.deckCounts[i]);
                    writer.ldelim();
                }
                if (message.nobles != null && message.nobles.length)
                    for (let i = 0; i < message.nobles.length; ++i)
                        $root.boardgame.splendor.NobleView.encode(message.nobles[i], writer.uint32(/* id 10, wireType 2 =*/82).fork(), q + 1).ldelim();
                if (message.players != null && message.players.length)
                    for (let i = 0; i < message.players.length; ++i)
                        $root.boardgame.splendor.PlayerPublic.encode(message.players[i], writer.uint32(/* id 11, wireType 2 =*/90).fork(), q + 1).ldelim();
                return writer;
            };

            /**
             * Decodes a GameStateNoti message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.GameStateNoti
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.GameStateNoti} GameStateNoti
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            GameStateNoti.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.GameStateNoti();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.roomId = reader.int64();
                            break;
                        }
                    case 2: {
                            message.state = reader.int32();
                            break;
                        }
                    case 3: {
                            message.turnNumber = reader.int32();
                            break;
                        }
                    case 4: {
                            message.currentTurnUserId = reader.int64();
                            break;
                        }
                    case 5: {
                            message.turnDeadlineEpochMs = reader.int64();
                            break;
                        }
                    case 6: {
                            message.finalRound = reader.bool();
                            break;
                        }
                    case 7: {
                            if (!(message.bank && message.bank.length))
                                message.bank = [];
                            message.bank.push($root.boardgame.splendor.TokenAmount.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    case 8: {
                            if (!(message.boardCards && message.boardCards.length))
                                message.boardCards = [];
                            message.boardCards.push($root.boardgame.splendor.CardView.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    case 9: {
                            if (!(message.deckCounts && message.deckCounts.length))
                                message.deckCounts = [];
                            if ((tag & 7) === 2) {
                                let end2 = reader.uint32() + reader.pos;
                                while (reader.pos < end2)
                                    message.deckCounts.push(reader.int32());
                            } else
                                message.deckCounts.push(reader.int32());
                            break;
                        }
                    case 10: {
                            if (!(message.nobles && message.nobles.length))
                                message.nobles = [];
                            message.nobles.push($root.boardgame.splendor.NobleView.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    case 11: {
                            if (!(message.players && message.players.length))
                                message.players = [];
                            message.players.push($root.boardgame.splendor.PlayerPublic.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for GameStateNoti
             * @function getTypeUrl
             * @memberof boardgame.splendor.GameStateNoti
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            GameStateNoti.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.GameStateNoti";
            };

            return GameStateNoti;
        })();

        splendor.TakeTokensReq = (function() {

            /**
             * Properties of a TakeTokensReq.
             * @memberof boardgame.splendor
             * @interface ITakeTokensReq
             * @extends IMessage
             * @property {boardgame.splendor.TakeMode|null} [mode] TakeTokensReq mode
             * @property {Array.<boardgame.splendor.GemColor>|null} [colors] TakeTokensReq colors
             */

            /**
             * Constructs a new TakeTokensReq.
             * @memberof boardgame.splendor
             * @classdesc Represents a TakeTokensReq.
             * @implements ITakeTokensReq
             * @implements MessageDescriptor<TakeTokensReq>
             * @constructor
             * @param {boardgame.splendor.ITakeTokensReq=} [properties] Properties to set
             */
            function TakeTokensReq(properties) {
                this.colors = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.TakeTokensReq
             * @static
             */
            TakeTokensReq.className = "TakeTokensReq";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.TakeTokensReq
             * @static
             */
            TakeTokensReq.classFullName = "boardgame.splendor.TakeTokensReq";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.TakeTokensReq
             * @static
             */
            TakeTokensReq.index = 9;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.TakeTokensReq
             * @static
             */
            TakeTokensReq.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.TakeTokensReq
             * @instance
             */
            TakeTokensReq.prototype.className = "TakeTokensReq";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.TakeTokensReq
             * @instance
             */
            TakeTokensReq.prototype.classFullName = "boardgame.splendor.TakeTokensReq";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.TakeTokensReq
             * @instance
             */
            TakeTokensReq.prototype.index = 9;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<TakeTokensReq>} descriptor
             * @memberof boardgame.splendor.TakeTokensReq
             * @instance
             */
            TakeTokensReq.prototype.descriptor = TakeTokensReq;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.TakeTokensReq
             * @instance
             */
            TakeTokensReq.prototype.file = splendor;

            /**
             * TakeTokensReq mode.
             * @member {boardgame.splendor.TakeMode} mode
             * @memberof boardgame.splendor.TakeTokensReq
             * @instance
             */
            TakeTokensReq.prototype.mode = 0;

            /**
             * TakeTokensReq colors.
             * @member {Array.<boardgame.splendor.GemColor>} colors
             * @memberof boardgame.splendor.TakeTokensReq
             * @instance
             */
            TakeTokensReq.prototype.colors = $util.emptyArray;

            /**
             * Creates a new TakeTokensReq instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.TakeTokensReq
             * @static
             * @param {boardgame.splendor.ITakeTokensReq=} [properties] Properties to set
             * @returns {boardgame.splendor.TakeTokensReq} TakeTokensReq instance
             */
            TakeTokensReq.create = function create(properties) {
                return new TakeTokensReq(properties);
            };

            /**
             * Encodes the specified TakeTokensReq message. Does not implicitly {@link boardgame.splendor.TakeTokensReq.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.TakeTokensReq
             * @static
             * @param {boardgame.splendor.TakeTokensReq} message TakeTokensReq message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            TakeTokensReq.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.mode != null && Object.hasOwnProperty.call(message, "mode"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int32(message.mode);
                if (message.colors != null && message.colors.length) {
                    writer.uint32(/* id 2, wireType 2 =*/18).fork();
                    for (let i = 0; i < message.colors.length; ++i)
                        writer.int32(message.colors[i]);
                    writer.ldelim();
                }
                return writer;
            };

            /**
             * Decodes a TakeTokensReq message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.TakeTokensReq
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.TakeTokensReq} TakeTokensReq
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            TakeTokensReq.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.TakeTokensReq();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.mode = reader.int32();
                            break;
                        }
                    case 2: {
                            if (!(message.colors && message.colors.length))
                                message.colors = [];
                            if ((tag & 7) === 2) {
                                let end2 = reader.uint32() + reader.pos;
                                while (reader.pos < end2)
                                    message.colors.push(reader.int32());
                            } else
                                message.colors.push(reader.int32());
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for TakeTokensReq
             * @function getTypeUrl
             * @memberof boardgame.splendor.TakeTokensReq
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            TakeTokensReq.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.TakeTokensReq";
            };

            return TakeTokensReq;
        })();

        splendor.ReserveCardReq = (function() {

            /**
             * Properties of a ReserveCardReq.
             * @memberof boardgame.splendor
             * @interface IReserveCardReq
             * @extends IMessage
             * @property {boardgame.splendor.CardSource|null} [source] ReserveCardReq source
             * @property {number|null} [cardId] ReserveCardReq cardId
             * @property {boardgame.splendor.Tier|null} [deckTier] ReserveCardReq deckTier
             */

            /**
             * Constructs a new ReserveCardReq.
             * @memberof boardgame.splendor
             * @classdesc Represents a ReserveCardReq.
             * @implements IReserveCardReq
             * @implements MessageDescriptor<ReserveCardReq>
             * @constructor
             * @param {boardgame.splendor.IReserveCardReq=} [properties] Properties to set
             */
            function ReserveCardReq(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.ReserveCardReq
             * @static
             */
            ReserveCardReq.className = "ReserveCardReq";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.ReserveCardReq
             * @static
             */
            ReserveCardReq.classFullName = "boardgame.splendor.ReserveCardReq";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.ReserveCardReq
             * @static
             */
            ReserveCardReq.index = 10;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.ReserveCardReq
             * @static
             */
            ReserveCardReq.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.ReserveCardReq
             * @instance
             */
            ReserveCardReq.prototype.className = "ReserveCardReq";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.ReserveCardReq
             * @instance
             */
            ReserveCardReq.prototype.classFullName = "boardgame.splendor.ReserveCardReq";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.ReserveCardReq
             * @instance
             */
            ReserveCardReq.prototype.index = 10;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<ReserveCardReq>} descriptor
             * @memberof boardgame.splendor.ReserveCardReq
             * @instance
             */
            ReserveCardReq.prototype.descriptor = ReserveCardReq;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.ReserveCardReq
             * @instance
             */
            ReserveCardReq.prototype.file = splendor;

            /**
             * ReserveCardReq source.
             * @member {boardgame.splendor.CardSource} source
             * @memberof boardgame.splendor.ReserveCardReq
             * @instance
             */
            ReserveCardReq.prototype.source = 0;

            /**
             * ReserveCardReq cardId.
             * @member {number} cardId
             * @memberof boardgame.splendor.ReserveCardReq
             * @instance
             */
            ReserveCardReq.prototype.cardId = 0;

            /**
             * ReserveCardReq deckTier.
             * @member {boardgame.splendor.Tier} deckTier
             * @memberof boardgame.splendor.ReserveCardReq
             * @instance
             */
            ReserveCardReq.prototype.deckTier = 0;

            /**
             * Creates a new ReserveCardReq instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.ReserveCardReq
             * @static
             * @param {boardgame.splendor.IReserveCardReq=} [properties] Properties to set
             * @returns {boardgame.splendor.ReserveCardReq} ReserveCardReq instance
             */
            ReserveCardReq.create = function create(properties) {
                return new ReserveCardReq(properties);
            };

            /**
             * Encodes the specified ReserveCardReq message. Does not implicitly {@link boardgame.splendor.ReserveCardReq.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.ReserveCardReq
             * @static
             * @param {boardgame.splendor.ReserveCardReq} message ReserveCardReq message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            ReserveCardReq.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.source != null && Object.hasOwnProperty.call(message, "source"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int32(message.source);
                if (message.cardId != null && Object.hasOwnProperty.call(message, "cardId"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int32(message.cardId);
                if (message.deckTier != null && Object.hasOwnProperty.call(message, "deckTier"))
                    writer.uint32(/* id 3, wireType 0 =*/24).int32(message.deckTier);
                return writer;
            };

            /**
             * Decodes a ReserveCardReq message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.ReserveCardReq
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.ReserveCardReq} ReserveCardReq
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            ReserveCardReq.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.ReserveCardReq();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.source = reader.int32();
                            break;
                        }
                    case 2: {
                            message.cardId = reader.int32();
                            break;
                        }
                    case 3: {
                            message.deckTier = reader.int32();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for ReserveCardReq
             * @function getTypeUrl
             * @memberof boardgame.splendor.ReserveCardReq
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            ReserveCardReq.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.ReserveCardReq";
            };

            return ReserveCardReq;
        })();

        splendor.PurchaseCardReq = (function() {

            /**
             * Properties of a PurchaseCardReq.
             * @memberof boardgame.splendor
             * @interface IPurchaseCardReq
             * @extends IMessage
             * @property {boardgame.splendor.CardSource|null} [source] PurchaseCardReq source
             * @property {number|null} [cardId] PurchaseCardReq cardId
             * @property {Array.<boardgame.splendor.TokenAmount>|null} [payment] PurchaseCardReq payment
             */

            /**
             * Constructs a new PurchaseCardReq.
             * @memberof boardgame.splendor
             * @classdesc Represents a PurchaseCardReq.
             * @implements IPurchaseCardReq
             * @implements MessageDescriptor<PurchaseCardReq>
             * @constructor
             * @param {boardgame.splendor.IPurchaseCardReq=} [properties] Properties to set
             */
            function PurchaseCardReq(properties) {
                this.payment = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.PurchaseCardReq
             * @static
             */
            PurchaseCardReq.className = "PurchaseCardReq";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.PurchaseCardReq
             * @static
             */
            PurchaseCardReq.classFullName = "boardgame.splendor.PurchaseCardReq";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.PurchaseCardReq
             * @static
             */
            PurchaseCardReq.index = 11;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.PurchaseCardReq
             * @static
             */
            PurchaseCardReq.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.PurchaseCardReq
             * @instance
             */
            PurchaseCardReq.prototype.className = "PurchaseCardReq";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.PurchaseCardReq
             * @instance
             */
            PurchaseCardReq.prototype.classFullName = "boardgame.splendor.PurchaseCardReq";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.PurchaseCardReq
             * @instance
             */
            PurchaseCardReq.prototype.index = 11;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<PurchaseCardReq>} descriptor
             * @memberof boardgame.splendor.PurchaseCardReq
             * @instance
             */
            PurchaseCardReq.prototype.descriptor = PurchaseCardReq;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.PurchaseCardReq
             * @instance
             */
            PurchaseCardReq.prototype.file = splendor;

            /**
             * PurchaseCardReq source.
             * @member {boardgame.splendor.CardSource} source
             * @memberof boardgame.splendor.PurchaseCardReq
             * @instance
             */
            PurchaseCardReq.prototype.source = 0;

            /**
             * PurchaseCardReq cardId.
             * @member {number} cardId
             * @memberof boardgame.splendor.PurchaseCardReq
             * @instance
             */
            PurchaseCardReq.prototype.cardId = 0;

            /**
             * PurchaseCardReq payment.
             * @member {Array.<boardgame.splendor.TokenAmount>} payment
             * @memberof boardgame.splendor.PurchaseCardReq
             * @instance
             */
            PurchaseCardReq.prototype.payment = $util.emptyArray;

            /**
             * Creates a new PurchaseCardReq instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.PurchaseCardReq
             * @static
             * @param {boardgame.splendor.IPurchaseCardReq=} [properties] Properties to set
             * @returns {boardgame.splendor.PurchaseCardReq} PurchaseCardReq instance
             */
            PurchaseCardReq.create = function create(properties) {
                return new PurchaseCardReq(properties);
            };

            /**
             * Encodes the specified PurchaseCardReq message. Does not implicitly {@link boardgame.splendor.PurchaseCardReq.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.PurchaseCardReq
             * @static
             * @param {boardgame.splendor.PurchaseCardReq} message PurchaseCardReq message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            PurchaseCardReq.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.source != null && Object.hasOwnProperty.call(message, "source"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int32(message.source);
                if (message.cardId != null && Object.hasOwnProperty.call(message, "cardId"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int32(message.cardId);
                if (message.payment != null && message.payment.length)
                    for (let i = 0; i < message.payment.length; ++i)
                        $root.boardgame.splendor.TokenAmount.encode(message.payment[i], writer.uint32(/* id 3, wireType 2 =*/26).fork(), q + 1).ldelim();
                return writer;
            };

            /**
             * Decodes a PurchaseCardReq message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.PurchaseCardReq
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.PurchaseCardReq} PurchaseCardReq
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            PurchaseCardReq.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.PurchaseCardReq();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.source = reader.int32();
                            break;
                        }
                    case 2: {
                            message.cardId = reader.int32();
                            break;
                        }
                    case 3: {
                            if (!(message.payment && message.payment.length))
                                message.payment = [];
                            message.payment.push($root.boardgame.splendor.TokenAmount.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for PurchaseCardReq
             * @function getTypeUrl
             * @memberof boardgame.splendor.PurchaseCardReq
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            PurchaseCardReq.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.PurchaseCardReq";
            };

            return PurchaseCardReq;
        })();

        splendor.DiscardTokensReq = (function() {

            /**
             * Properties of a DiscardTokensReq.
             * @memberof boardgame.splendor
             * @interface IDiscardTokensReq
             * @extends IMessage
             * @property {Array.<boardgame.splendor.TokenAmount>|null} [tokens] DiscardTokensReq tokens
             */

            /**
             * Constructs a new DiscardTokensReq.
             * @memberof boardgame.splendor
             * @classdesc Represents a DiscardTokensReq.
             * @implements IDiscardTokensReq
             * @implements MessageDescriptor<DiscardTokensReq>
             * @constructor
             * @param {boardgame.splendor.IDiscardTokensReq=} [properties] Properties to set
             */
            function DiscardTokensReq(properties) {
                this.tokens = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.DiscardTokensReq
             * @static
             */
            DiscardTokensReq.className = "DiscardTokensReq";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.DiscardTokensReq
             * @static
             */
            DiscardTokensReq.classFullName = "boardgame.splendor.DiscardTokensReq";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.DiscardTokensReq
             * @static
             */
            DiscardTokensReq.index = 12;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.DiscardTokensReq
             * @static
             */
            DiscardTokensReq.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.DiscardTokensReq
             * @instance
             */
            DiscardTokensReq.prototype.className = "DiscardTokensReq";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.DiscardTokensReq
             * @instance
             */
            DiscardTokensReq.prototype.classFullName = "boardgame.splendor.DiscardTokensReq";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.DiscardTokensReq
             * @instance
             */
            DiscardTokensReq.prototype.index = 12;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<DiscardTokensReq>} descriptor
             * @memberof boardgame.splendor.DiscardTokensReq
             * @instance
             */
            DiscardTokensReq.prototype.descriptor = DiscardTokensReq;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.DiscardTokensReq
             * @instance
             */
            DiscardTokensReq.prototype.file = splendor;

            /**
             * DiscardTokensReq tokens.
             * @member {Array.<boardgame.splendor.TokenAmount>} tokens
             * @memberof boardgame.splendor.DiscardTokensReq
             * @instance
             */
            DiscardTokensReq.prototype.tokens = $util.emptyArray;

            /**
             * Creates a new DiscardTokensReq instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.DiscardTokensReq
             * @static
             * @param {boardgame.splendor.IDiscardTokensReq=} [properties] Properties to set
             * @returns {boardgame.splendor.DiscardTokensReq} DiscardTokensReq instance
             */
            DiscardTokensReq.create = function create(properties) {
                return new DiscardTokensReq(properties);
            };

            /**
             * Encodes the specified DiscardTokensReq message. Does not implicitly {@link boardgame.splendor.DiscardTokensReq.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.DiscardTokensReq
             * @static
             * @param {boardgame.splendor.DiscardTokensReq} message DiscardTokensReq message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            DiscardTokensReq.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.tokens != null && message.tokens.length)
                    for (let i = 0; i < message.tokens.length; ++i)
                        $root.boardgame.splendor.TokenAmount.encode(message.tokens[i], writer.uint32(/* id 1, wireType 2 =*/10).fork(), q + 1).ldelim();
                return writer;
            };

            /**
             * Decodes a DiscardTokensReq message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.DiscardTokensReq
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.DiscardTokensReq} DiscardTokensReq
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            DiscardTokensReq.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.DiscardTokensReq();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            if (!(message.tokens && message.tokens.length))
                                message.tokens = [];
                            message.tokens.push($root.boardgame.splendor.TokenAmount.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for DiscardTokensReq
             * @function getTypeUrl
             * @memberof boardgame.splendor.DiscardTokensReq
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            DiscardTokensReq.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.DiscardTokensReq";
            };

            return DiscardTokensReq;
        })();

        splendor.TurnChangedNoti = (function() {

            /**
             * Properties of a TurnChangedNoti.
             * @memberof boardgame.splendor
             * @interface ITurnChangedNoti
             * @extends IMessage
             * @property {number|null} [turnNumber] TurnChangedNoti turnNumber
             * @property {number|Long|null} [currentTurnUserId] TurnChangedNoti currentTurnUserId
             * @property {number|Long|null} [turnDeadlineEpochMs] TurnChangedNoti turnDeadlineEpochMs
             * @property {boolean|null} [finalRound] TurnChangedNoti finalRound
             */

            /**
             * Constructs a new TurnChangedNoti.
             * @memberof boardgame.splendor
             * @classdesc Represents a TurnChangedNoti.
             * @implements ITurnChangedNoti
             * @implements MessageDescriptor<TurnChangedNoti>
             * @constructor
             * @param {boardgame.splendor.ITurnChangedNoti=} [properties] Properties to set
             */
            function TurnChangedNoti(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.TurnChangedNoti
             * @static
             */
            TurnChangedNoti.className = "TurnChangedNoti";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.TurnChangedNoti
             * @static
             */
            TurnChangedNoti.classFullName = "boardgame.splendor.TurnChangedNoti";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.TurnChangedNoti
             * @static
             */
            TurnChangedNoti.index = 13;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.TurnChangedNoti
             * @static
             */
            TurnChangedNoti.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.TurnChangedNoti
             * @instance
             */
            TurnChangedNoti.prototype.className = "TurnChangedNoti";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.TurnChangedNoti
             * @instance
             */
            TurnChangedNoti.prototype.classFullName = "boardgame.splendor.TurnChangedNoti";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.TurnChangedNoti
             * @instance
             */
            TurnChangedNoti.prototype.index = 13;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<TurnChangedNoti>} descriptor
             * @memberof boardgame.splendor.TurnChangedNoti
             * @instance
             */
            TurnChangedNoti.prototype.descriptor = TurnChangedNoti;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.TurnChangedNoti
             * @instance
             */
            TurnChangedNoti.prototype.file = splendor;

            /**
             * TurnChangedNoti turnNumber.
             * @member {number} turnNumber
             * @memberof boardgame.splendor.TurnChangedNoti
             * @instance
             */
            TurnChangedNoti.prototype.turnNumber = 0;

            /**
             * TurnChangedNoti currentTurnUserId.
             * @member {number|Long} currentTurnUserId
             * @memberof boardgame.splendor.TurnChangedNoti
             * @instance
             */
            TurnChangedNoti.prototype.currentTurnUserId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * TurnChangedNoti turnDeadlineEpochMs.
             * @member {number|Long} turnDeadlineEpochMs
             * @memberof boardgame.splendor.TurnChangedNoti
             * @instance
             */
            TurnChangedNoti.prototype.turnDeadlineEpochMs = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * TurnChangedNoti finalRound.
             * @member {boolean} finalRound
             * @memberof boardgame.splendor.TurnChangedNoti
             * @instance
             */
            TurnChangedNoti.prototype.finalRound = false;

            /**
             * Creates a new TurnChangedNoti instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.TurnChangedNoti
             * @static
             * @param {boardgame.splendor.ITurnChangedNoti=} [properties] Properties to set
             * @returns {boardgame.splendor.TurnChangedNoti} TurnChangedNoti instance
             */
            TurnChangedNoti.create = function create(properties) {
                return new TurnChangedNoti(properties);
            };

            /**
             * Encodes the specified TurnChangedNoti message. Does not implicitly {@link boardgame.splendor.TurnChangedNoti.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.TurnChangedNoti
             * @static
             * @param {boardgame.splendor.TurnChangedNoti} message TurnChangedNoti message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            TurnChangedNoti.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.turnNumber != null && Object.hasOwnProperty.call(message, "turnNumber"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int32(message.turnNumber);
                if (message.currentTurnUserId != null && Object.hasOwnProperty.call(message, "currentTurnUserId"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int64(message.currentTurnUserId);
                if (message.turnDeadlineEpochMs != null && Object.hasOwnProperty.call(message, "turnDeadlineEpochMs"))
                    writer.uint32(/* id 3, wireType 0 =*/24).int64(message.turnDeadlineEpochMs);
                if (message.finalRound != null && Object.hasOwnProperty.call(message, "finalRound"))
                    writer.uint32(/* id 4, wireType 0 =*/32).bool(message.finalRound);
                return writer;
            };

            /**
             * Decodes a TurnChangedNoti message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.TurnChangedNoti
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.TurnChangedNoti} TurnChangedNoti
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            TurnChangedNoti.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.TurnChangedNoti();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.turnNumber = reader.int32();
                            break;
                        }
                    case 2: {
                            message.currentTurnUserId = reader.int64();
                            break;
                        }
                    case 3: {
                            message.turnDeadlineEpochMs = reader.int64();
                            break;
                        }
                    case 4: {
                            message.finalRound = reader.bool();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for TurnChangedNoti
             * @function getTypeUrl
             * @memberof boardgame.splendor.TurnChangedNoti
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            TurnChangedNoti.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.TurnChangedNoti";
            };

            return TurnChangedNoti;
        })();

        splendor.CardView = (function() {

            /**
             * Properties of a CardView.
             * @memberof boardgame.splendor
             * @interface ICardView
             * @extends IMessage
             * @property {number|null} [cardId] CardView cardId
             * @property {boardgame.splendor.Tier|null} [tier] CardView tier
             * @property {boardgame.splendor.GemColor|null} [bonus] CardView bonus
             * @property {number|null} [prestige] CardView prestige
             * @property {Array.<boardgame.splendor.TokenAmount>|null} [cost] CardView cost
             */

            /**
             * Constructs a new CardView.
             * @memberof boardgame.splendor
             * @classdesc Represents a CardView.
             * @implements ICardView
             * @implements MessageDescriptor<CardView>
             * @constructor
             * @param {boardgame.splendor.ICardView=} [properties] Properties to set
             */
            function CardView(properties) {
                this.cost = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.CardView
             * @static
             */
            CardView.className = "CardView";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.CardView
             * @static
             */
            CardView.classFullName = "boardgame.splendor.CardView";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.CardView
             * @static
             */
            CardView.index = 14;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.CardView
             * @static
             */
            CardView.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.className = "CardView";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.classFullName = "boardgame.splendor.CardView";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.index = 14;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<CardView>} descriptor
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.descriptor = CardView;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.file = splendor;

            /**
             * CardView cardId.
             * @member {number} cardId
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.cardId = 0;

            /**
             * CardView tier.
             * @member {boardgame.splendor.Tier} tier
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.tier = 0;

            /**
             * CardView bonus.
             * @member {boardgame.splendor.GemColor} bonus
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.bonus = 0;

            /**
             * CardView prestige.
             * @member {number} prestige
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.prestige = 0;

            /**
             * CardView cost.
             * @member {Array.<boardgame.splendor.TokenAmount>} cost
             * @memberof boardgame.splendor.CardView
             * @instance
             */
            CardView.prototype.cost = $util.emptyArray;

            /**
             * Creates a new CardView instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.CardView
             * @static
             * @param {boardgame.splendor.ICardView=} [properties] Properties to set
             * @returns {boardgame.splendor.CardView} CardView instance
             */
            CardView.create = function create(properties) {
                return new CardView(properties);
            };

            /**
             * Encodes the specified CardView message. Does not implicitly {@link boardgame.splendor.CardView.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.CardView
             * @static
             * @param {boardgame.splendor.CardView} message CardView message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            CardView.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.cardId != null && Object.hasOwnProperty.call(message, "cardId"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int32(message.cardId);
                if (message.tier != null && Object.hasOwnProperty.call(message, "tier"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int32(message.tier);
                if (message.bonus != null && Object.hasOwnProperty.call(message, "bonus"))
                    writer.uint32(/* id 3, wireType 0 =*/24).int32(message.bonus);
                if (message.prestige != null && Object.hasOwnProperty.call(message, "prestige"))
                    writer.uint32(/* id 4, wireType 0 =*/32).int32(message.prestige);
                if (message.cost != null && message.cost.length)
                    for (let i = 0; i < message.cost.length; ++i)
                        $root.boardgame.splendor.TokenAmount.encode(message.cost[i], writer.uint32(/* id 5, wireType 2 =*/42).fork(), q + 1).ldelim();
                return writer;
            };

            /**
             * Decodes a CardView message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.CardView
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.CardView} CardView
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            CardView.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.CardView();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.cardId = reader.int32();
                            break;
                        }
                    case 2: {
                            message.tier = reader.int32();
                            break;
                        }
                    case 3: {
                            message.bonus = reader.int32();
                            break;
                        }
                    case 4: {
                            message.prestige = reader.int32();
                            break;
                        }
                    case 5: {
                            if (!(message.cost && message.cost.length))
                                message.cost = [];
                            message.cost.push($root.boardgame.splendor.TokenAmount.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for CardView
             * @function getTypeUrl
             * @memberof boardgame.splendor.CardView
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            CardView.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.CardView";
            };

            return CardView;
        })();

        splendor.NobleView = (function() {

            /**
             * Properties of a NobleView.
             * @memberof boardgame.splendor
             * @interface INobleView
             * @extends IMessage
             * @property {number|null} [nobleId] NobleView nobleId
             * @property {number|null} [prestige] NobleView prestige
             * @property {Array.<boardgame.splendor.TokenAmount>|null} [requirement] NobleView requirement
             */

            /**
             * Constructs a new NobleView.
             * @memberof boardgame.splendor
             * @classdesc Represents a NobleView.
             * @implements INobleView
             * @implements MessageDescriptor<NobleView>
             * @constructor
             * @param {boardgame.splendor.INobleView=} [properties] Properties to set
             */
            function NobleView(properties) {
                this.requirement = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.NobleView
             * @static
             */
            NobleView.className = "NobleView";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.NobleView
             * @static
             */
            NobleView.classFullName = "boardgame.splendor.NobleView";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.NobleView
             * @static
             */
            NobleView.index = 15;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.NobleView
             * @static
             */
            NobleView.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.NobleView
             * @instance
             */
            NobleView.prototype.className = "NobleView";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.NobleView
             * @instance
             */
            NobleView.prototype.classFullName = "boardgame.splendor.NobleView";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.NobleView
             * @instance
             */
            NobleView.prototype.index = 15;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<NobleView>} descriptor
             * @memberof boardgame.splendor.NobleView
             * @instance
             */
            NobleView.prototype.descriptor = NobleView;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.NobleView
             * @instance
             */
            NobleView.prototype.file = splendor;

            /**
             * NobleView nobleId.
             * @member {number} nobleId
             * @memberof boardgame.splendor.NobleView
             * @instance
             */
            NobleView.prototype.nobleId = 0;

            /**
             * NobleView prestige.
             * @member {number} prestige
             * @memberof boardgame.splendor.NobleView
             * @instance
             */
            NobleView.prototype.prestige = 0;

            /**
             * NobleView requirement.
             * @member {Array.<boardgame.splendor.TokenAmount>} requirement
             * @memberof boardgame.splendor.NobleView
             * @instance
             */
            NobleView.prototype.requirement = $util.emptyArray;

            /**
             * Creates a new NobleView instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.NobleView
             * @static
             * @param {boardgame.splendor.INobleView=} [properties] Properties to set
             * @returns {boardgame.splendor.NobleView} NobleView instance
             */
            NobleView.create = function create(properties) {
                return new NobleView(properties);
            };

            /**
             * Encodes the specified NobleView message. Does not implicitly {@link boardgame.splendor.NobleView.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.NobleView
             * @static
             * @param {boardgame.splendor.NobleView} message NobleView message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            NobleView.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.nobleId != null && Object.hasOwnProperty.call(message, "nobleId"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int32(message.nobleId);
                if (message.prestige != null && Object.hasOwnProperty.call(message, "prestige"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int32(message.prestige);
                if (message.requirement != null && message.requirement.length)
                    for (let i = 0; i < message.requirement.length; ++i)
                        $root.boardgame.splendor.TokenAmount.encode(message.requirement[i], writer.uint32(/* id 3, wireType 2 =*/26).fork(), q + 1).ldelim();
                return writer;
            };

            /**
             * Decodes a NobleView message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.NobleView
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.NobleView} NobleView
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            NobleView.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.NobleView();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.nobleId = reader.int32();
                            break;
                        }
                    case 2: {
                            message.prestige = reader.int32();
                            break;
                        }
                    case 3: {
                            if (!(message.requirement && message.requirement.length))
                                message.requirement = [];
                            message.requirement.push($root.boardgame.splendor.TokenAmount.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for NobleView
             * @function getTypeUrl
             * @memberof boardgame.splendor.NobleView
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            NobleView.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.NobleView";
            };

            return NobleView;
        })();

        splendor.NobleVisitNoti = (function() {

            /**
             * Properties of a NobleVisitNoti.
             * @memberof boardgame.splendor
             * @interface INobleVisitNoti
             * @extends IMessage
             * @property {number|Long|null} [userId] NobleVisitNoti userId
             * @property {number|null} [nobleId] NobleVisitNoti nobleId
             */

            /**
             * Constructs a new NobleVisitNoti.
             * @memberof boardgame.splendor
             * @classdesc Represents a NobleVisitNoti.
             * @implements INobleVisitNoti
             * @implements MessageDescriptor<NobleVisitNoti>
             * @constructor
             * @param {boardgame.splendor.INobleVisitNoti=} [properties] Properties to set
             */
            function NobleVisitNoti(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.NobleVisitNoti
             * @static
             */
            NobleVisitNoti.className = "NobleVisitNoti";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.NobleVisitNoti
             * @static
             */
            NobleVisitNoti.classFullName = "boardgame.splendor.NobleVisitNoti";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.NobleVisitNoti
             * @static
             */
            NobleVisitNoti.index = 16;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.NobleVisitNoti
             * @static
             */
            NobleVisitNoti.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.NobleVisitNoti
             * @instance
             */
            NobleVisitNoti.prototype.className = "NobleVisitNoti";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.NobleVisitNoti
             * @instance
             */
            NobleVisitNoti.prototype.classFullName = "boardgame.splendor.NobleVisitNoti";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.NobleVisitNoti
             * @instance
             */
            NobleVisitNoti.prototype.index = 16;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<NobleVisitNoti>} descriptor
             * @memberof boardgame.splendor.NobleVisitNoti
             * @instance
             */
            NobleVisitNoti.prototype.descriptor = NobleVisitNoti;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.NobleVisitNoti
             * @instance
             */
            NobleVisitNoti.prototype.file = splendor;

            /**
             * NobleVisitNoti userId.
             * @member {number|Long} userId
             * @memberof boardgame.splendor.NobleVisitNoti
             * @instance
             */
            NobleVisitNoti.prototype.userId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * NobleVisitNoti nobleId.
             * @member {number} nobleId
             * @memberof boardgame.splendor.NobleVisitNoti
             * @instance
             */
            NobleVisitNoti.prototype.nobleId = 0;

            /**
             * Creates a new NobleVisitNoti instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.NobleVisitNoti
             * @static
             * @param {boardgame.splendor.INobleVisitNoti=} [properties] Properties to set
             * @returns {boardgame.splendor.NobleVisitNoti} NobleVisitNoti instance
             */
            NobleVisitNoti.create = function create(properties) {
                return new NobleVisitNoti(properties);
            };

            /**
             * Encodes the specified NobleVisitNoti message. Does not implicitly {@link boardgame.splendor.NobleVisitNoti.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.NobleVisitNoti
             * @static
             * @param {boardgame.splendor.NobleVisitNoti} message NobleVisitNoti message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            NobleVisitNoti.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.userId != null && Object.hasOwnProperty.call(message, "userId"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int64(message.userId);
                if (message.nobleId != null && Object.hasOwnProperty.call(message, "nobleId"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int32(message.nobleId);
                return writer;
            };

            /**
             * Decodes a NobleVisitNoti message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.NobleVisitNoti
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.NobleVisitNoti} NobleVisitNoti
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            NobleVisitNoti.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.NobleVisitNoti();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.userId = reader.int64();
                            break;
                        }
                    case 2: {
                            message.nobleId = reader.int32();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for NobleVisitNoti
             * @function getTypeUrl
             * @memberof boardgame.splendor.NobleVisitNoti
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            NobleVisitNoti.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.NobleVisitNoti";
            };

            return NobleVisitNoti;
        })();

        splendor.PlayerConnectionNoti = (function() {

            /**
             * Properties of a PlayerConnectionNoti.
             * @memberof boardgame.splendor
             * @interface IPlayerConnectionNoti
             * @extends IMessage
             * @property {number|Long|null} [userId] PlayerConnectionNoti userId
             * @property {boardgame.splendor.PlayerConn|null} [conn] PlayerConnectionNoti conn
             * @property {number|Long|null} [reconnectDeadlineEpochMs] PlayerConnectionNoti reconnectDeadlineEpochMs
             */

            /**
             * Constructs a new PlayerConnectionNoti.
             * @memberof boardgame.splendor
             * @classdesc Represents a PlayerConnectionNoti.
             * @implements IPlayerConnectionNoti
             * @implements MessageDescriptor<PlayerConnectionNoti>
             * @constructor
             * @param {boardgame.splendor.IPlayerConnectionNoti=} [properties] Properties to set
             */
            function PlayerConnectionNoti(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @static
             */
            PlayerConnectionNoti.className = "PlayerConnectionNoti";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @static
             */
            PlayerConnectionNoti.classFullName = "boardgame.splendor.PlayerConnectionNoti";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @static
             */
            PlayerConnectionNoti.index = 17;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @static
             */
            PlayerConnectionNoti.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @instance
             */
            PlayerConnectionNoti.prototype.className = "PlayerConnectionNoti";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @instance
             */
            PlayerConnectionNoti.prototype.classFullName = "boardgame.splendor.PlayerConnectionNoti";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @instance
             */
            PlayerConnectionNoti.prototype.index = 17;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<PlayerConnectionNoti>} descriptor
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @instance
             */
            PlayerConnectionNoti.prototype.descriptor = PlayerConnectionNoti;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @instance
             */
            PlayerConnectionNoti.prototype.file = splendor;

            /**
             * PlayerConnectionNoti userId.
             * @member {number|Long} userId
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @instance
             */
            PlayerConnectionNoti.prototype.userId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * PlayerConnectionNoti conn.
             * @member {boardgame.splendor.PlayerConn} conn
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @instance
             */
            PlayerConnectionNoti.prototype.conn = 0;

            /**
             * PlayerConnectionNoti reconnectDeadlineEpochMs.
             * @member {number|Long} reconnectDeadlineEpochMs
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @instance
             */
            PlayerConnectionNoti.prototype.reconnectDeadlineEpochMs = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * Creates a new PlayerConnectionNoti instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @static
             * @param {boardgame.splendor.IPlayerConnectionNoti=} [properties] Properties to set
             * @returns {boardgame.splendor.PlayerConnectionNoti} PlayerConnectionNoti instance
             */
            PlayerConnectionNoti.create = function create(properties) {
                return new PlayerConnectionNoti(properties);
            };

            /**
             * Encodes the specified PlayerConnectionNoti message. Does not implicitly {@link boardgame.splendor.PlayerConnectionNoti.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @static
             * @param {boardgame.splendor.PlayerConnectionNoti} message PlayerConnectionNoti message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            PlayerConnectionNoti.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.userId != null && Object.hasOwnProperty.call(message, "userId"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int64(message.userId);
                if (message.conn != null && Object.hasOwnProperty.call(message, "conn"))
                    writer.uint32(/* id 2, wireType 0 =*/16).int32(message.conn);
                if (message.reconnectDeadlineEpochMs != null && Object.hasOwnProperty.call(message, "reconnectDeadlineEpochMs"))
                    writer.uint32(/* id 3, wireType 0 =*/24).int64(message.reconnectDeadlineEpochMs);
                return writer;
            };

            /**
             * Decodes a PlayerConnectionNoti message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.PlayerConnectionNoti} PlayerConnectionNoti
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            PlayerConnectionNoti.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.PlayerConnectionNoti();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.userId = reader.int64();
                            break;
                        }
                    case 2: {
                            message.conn = reader.int32();
                            break;
                        }
                    case 3: {
                            message.reconnectDeadlineEpochMs = reader.int64();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for PlayerConnectionNoti
             * @function getTypeUrl
             * @memberof boardgame.splendor.PlayerConnectionNoti
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            PlayerConnectionNoti.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.PlayerConnectionNoti";
            };

            return PlayerConnectionNoti;
        })();

        splendor.GameOverNoti = (function() {

            /**
             * Properties of a GameOverNoti.
             * @memberof boardgame.splendor
             * @interface IGameOverNoti
             * @extends IMessage
             * @property {Array.<boardgame.splendor.ResultRow>|null} [ranking] GameOverNoti ranking
             * @property {string|null} [reason] GameOverNoti reason
             */

            /**
             * Constructs a new GameOverNoti.
             * @memberof boardgame.splendor
             * @classdesc Represents a GameOverNoti.
             * @implements IGameOverNoti
             * @implements MessageDescriptor<GameOverNoti>
             * @constructor
             * @param {boardgame.splendor.IGameOverNoti=} [properties] Properties to set
             */
            function GameOverNoti(properties) {
                this.ranking = [];
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.GameOverNoti
             * @static
             */
            GameOverNoti.className = "GameOverNoti";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.GameOverNoti
             * @static
             */
            GameOverNoti.classFullName = "boardgame.splendor.GameOverNoti";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.GameOverNoti
             * @static
             */
            GameOverNoti.index = 18;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.GameOverNoti
             * @static
             */
            GameOverNoti.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.GameOverNoti
             * @instance
             */
            GameOverNoti.prototype.className = "GameOverNoti";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.GameOverNoti
             * @instance
             */
            GameOverNoti.prototype.classFullName = "boardgame.splendor.GameOverNoti";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.GameOverNoti
             * @instance
             */
            GameOverNoti.prototype.index = 18;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<GameOverNoti>} descriptor
             * @memberof boardgame.splendor.GameOverNoti
             * @instance
             */
            GameOverNoti.prototype.descriptor = GameOverNoti;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.GameOverNoti
             * @instance
             */
            GameOverNoti.prototype.file = splendor;

            /**
             * GameOverNoti ranking.
             * @member {Array.<boardgame.splendor.ResultRow>} ranking
             * @memberof boardgame.splendor.GameOverNoti
             * @instance
             */
            GameOverNoti.prototype.ranking = $util.emptyArray;

            /**
             * GameOverNoti reason.
             * @member {string} reason
             * @memberof boardgame.splendor.GameOverNoti
             * @instance
             */
            GameOverNoti.prototype.reason = "";

            /**
             * Creates a new GameOverNoti instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.GameOverNoti
             * @static
             * @param {boardgame.splendor.IGameOverNoti=} [properties] Properties to set
             * @returns {boardgame.splendor.GameOverNoti} GameOverNoti instance
             */
            GameOverNoti.create = function create(properties) {
                return new GameOverNoti(properties);
            };

            /**
             * Encodes the specified GameOverNoti message. Does not implicitly {@link boardgame.splendor.GameOverNoti.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.GameOverNoti
             * @static
             * @param {boardgame.splendor.GameOverNoti} message GameOverNoti message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            GameOverNoti.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.ranking != null && message.ranking.length)
                    for (let i = 0; i < message.ranking.length; ++i)
                        $root.boardgame.splendor.ResultRow.encode(message.ranking[i], writer.uint32(/* id 1, wireType 2 =*/10).fork(), q + 1).ldelim();
                if (message.reason != null && Object.hasOwnProperty.call(message, "reason"))
                    writer.uint32(/* id 2, wireType 2 =*/18).string(message.reason);
                return writer;
            };

            /**
             * Decodes a GameOverNoti message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.GameOverNoti
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.GameOverNoti} GameOverNoti
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            GameOverNoti.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.GameOverNoti();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            if (!(message.ranking && message.ranking.length))
                                message.ranking = [];
                            message.ranking.push($root.boardgame.splendor.ResultRow.decode(reader, reader.uint32(), undefined, long + 1));
                            break;
                        }
                    case 2: {
                            message.reason = reader.string();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for GameOverNoti
             * @function getTypeUrl
             * @memberof boardgame.splendor.GameOverNoti
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            GameOverNoti.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.GameOverNoti";
            };

            return GameOverNoti;
        })();

        splendor.RematchReq = (function() {

            /**
             * Properties of a RematchReq.
             * @memberof boardgame.splendor
             * @interface IRematchReq
             * @extends IMessage
             */

            /**
             * Constructs a new RematchReq.
             * @memberof boardgame.splendor
             * @classdesc Represents a RematchReq.
             * @implements IRematchReq
             * @implements MessageDescriptor<RematchReq>
             * @constructor
             * @param {boardgame.splendor.IRematchReq=} [properties] Properties to set
             */
            function RematchReq(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.RematchReq
             * @static
             */
            RematchReq.className = "RematchReq";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.RematchReq
             * @static
             */
            RematchReq.classFullName = "boardgame.splendor.RematchReq";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.RematchReq
             * @static
             */
            RematchReq.index = 19;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.RematchReq
             * @static
             */
            RematchReq.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.RematchReq
             * @instance
             */
            RematchReq.prototype.className = "RematchReq";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.RematchReq
             * @instance
             */
            RematchReq.prototype.classFullName = "boardgame.splendor.RematchReq";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.RematchReq
             * @instance
             */
            RematchReq.prototype.index = 19;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<RematchReq>} descriptor
             * @memberof boardgame.splendor.RematchReq
             * @instance
             */
            RematchReq.prototype.descriptor = RematchReq;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.RematchReq
             * @instance
             */
            RematchReq.prototype.file = splendor;

            /**
             * Creates a new RematchReq instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.RematchReq
             * @static
             * @param {boardgame.splendor.IRematchReq=} [properties] Properties to set
             * @returns {boardgame.splendor.RematchReq} RematchReq instance
             */
            RematchReq.create = function create(properties) {
                return new RematchReq(properties);
            };

            /**
             * Encodes the specified RematchReq message. Does not implicitly {@link boardgame.splendor.RematchReq.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.RematchReq
             * @static
             * @param {boardgame.splendor.RematchReq} message RematchReq message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            RematchReq.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                return writer;
            };

            /**
             * Decodes a RematchReq message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.RematchReq
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.RematchReq} RematchReq
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            RematchReq.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.RematchReq();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for RematchReq
             * @function getTypeUrl
             * @memberof boardgame.splendor.RematchReq
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            RematchReq.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.RematchReq";
            };

            return RematchReq;
        })();

        splendor.ResultRow = (function() {

            /**
             * Properties of a ResultRow.
             * @memberof boardgame.splendor
             * @interface IResultRow
             * @extends IMessage
             * @property {number|Long|null} [userId] ResultRow userId
             * @property {string|null} [nickname] ResultRow nickname
             * @property {number|null} [rank] ResultRow rank
             * @property {number|null} [prestige] ResultRow prestige
             * @property {number|null} [ownedCards] ResultRow ownedCards
             * @property {boolean|null} [isWinner] ResultRow isWinner
             */

            /**
             * Constructs a new ResultRow.
             * @memberof boardgame.splendor
             * @classdesc Represents a ResultRow.
             * @implements IResultRow
             * @implements MessageDescriptor<ResultRow>
             * @constructor
             * @param {boardgame.splendor.IResultRow=} [properties] Properties to set
             */
            function ResultRow(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null && keys[i] !== "__proto__")
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * static className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.ResultRow
             * @static
             */
            ResultRow.className = "ResultRow";

            /**
             * static classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.ResultRow
             * @static
             */
            ResultRow.classFullName = "boardgame.splendor.ResultRow";

            /**
             * static index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.ResultRow
             * @static
             */
            ResultRow.index = 20;

            /**
             * MessageDescriptor property static file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.ResultRow
             * @static
             */
            ResultRow.file = splendor;

            /**
             * IMessage property className: string. Added by GameAnvil.
             * @member {string} className
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.className = "ResultRow";

            /**
             * IMessage property classFullName: string. Added by GameAnvil.
             * @member {string} classFullName
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.classFullName = "boardgame.splendor.ResultRow";

            /**
             * IMessage property index: number. Added by GameAnvil.
             * @member {number} index
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.index = 20;

            /**
             * IMessage property descriptor: MessageDescriptor. Added by GameAnvil.
             * @member {MessageDescriptor<ResultRow>} descriptor
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.descriptor = ResultRow;

            /**
             * MessageDescriptor property file: FileDescriptor. Added by GameAnvil.
             * @member {FileDescriptor} file
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.file = splendor;

            /**
             * ResultRow userId.
             * @member {number|Long} userId
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.userId = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

            /**
             * ResultRow nickname.
             * @member {string} nickname
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.nickname = "";

            /**
             * ResultRow rank.
             * @member {number} rank
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.rank = 0;

            /**
             * ResultRow prestige.
             * @member {number} prestige
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.prestige = 0;

            /**
             * ResultRow ownedCards.
             * @member {number} ownedCards
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.ownedCards = 0;

            /**
             * ResultRow isWinner.
             * @member {boolean} isWinner
             * @memberof boardgame.splendor.ResultRow
             * @instance
             */
            ResultRow.prototype.isWinner = false;

            /**
             * Creates a new ResultRow instance using the specified properties.
             * @function create
             * @memberof boardgame.splendor.ResultRow
             * @static
             * @param {boardgame.splendor.IResultRow=} [properties] Properties to set
             * @returns {boardgame.splendor.ResultRow} ResultRow instance
             */
            ResultRow.create = function create(properties) {
                return new ResultRow(properties);
            };

            /**
             * Encodes the specified ResultRow message. Does not implicitly {@link boardgame.splendor.ResultRow.verify|verify} messages.
             * @function encode
             * @memberof boardgame.splendor.ResultRow
             * @static
             * @param {boardgame.splendor.ResultRow} message ResultRow message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            ResultRow.encode = function encode(message, writer, q) {
                if (!writer)
                    writer = $Writer.create();
                if (q === undefined)
                    q = 0;
                if (q > $util.recursionLimit)
                    throw Error("max depth exceeded");
                if (message.userId != null && Object.hasOwnProperty.call(message, "userId"))
                    writer.uint32(/* id 1, wireType 0 =*/8).int64(message.userId);
                if (message.nickname != null && Object.hasOwnProperty.call(message, "nickname"))
                    writer.uint32(/* id 2, wireType 2 =*/18).string(message.nickname);
                if (message.rank != null && Object.hasOwnProperty.call(message, "rank"))
                    writer.uint32(/* id 3, wireType 0 =*/24).int32(message.rank);
                if (message.prestige != null && Object.hasOwnProperty.call(message, "prestige"))
                    writer.uint32(/* id 4, wireType 0 =*/32).int32(message.prestige);
                if (message.ownedCards != null && Object.hasOwnProperty.call(message, "ownedCards"))
                    writer.uint32(/* id 5, wireType 0 =*/40).int32(message.ownedCards);
                if (message.isWinner != null && Object.hasOwnProperty.call(message, "isWinner"))
                    writer.uint32(/* id 6, wireType 0 =*/48).bool(message.isWinner);
                return writer;
            };

            /**
             * Decodes a ResultRow message from the specified reader or buffer.
             * @function decode
             * @memberof boardgame.splendor.ResultRow
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {boardgame.splendor.ResultRow} ResultRow
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            ResultRow.decode = function decode(reader, length, error, long) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                if (long === undefined)
                    long = 0;
                if (long > $Reader.recursionLimit)
                    throw Error("maximum nesting depth exceeded");
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.boardgame.splendor.ResultRow();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.userId = reader.int64();
                            break;
                        }
                    case 2: {
                            message.nickname = reader.string();
                            break;
                        }
                    case 3: {
                            message.rank = reader.int32();
                            break;
                        }
                    case 4: {
                            message.prestige = reader.int32();
                            break;
                        }
                    case 5: {
                            message.ownedCards = reader.int32();
                            break;
                        }
                    case 6: {
                            message.isWinner = reader.bool();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7, long);
                        break;
                    }
                }
                return message;
            };

            /**
             * Gets the default type url for ResultRow
             * @function getTypeUrl
             * @memberof boardgame.splendor.ResultRow
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            ResultRow.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/boardgame.splendor.ResultRow";
            };

            return ResultRow;
        })();

        return splendor;
    })();

    return boardgame;
})();

export { $root as default };
